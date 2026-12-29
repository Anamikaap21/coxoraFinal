const slugify = require('slugify');
const Property = require('../models/Property');
const PropertyCategory = require('../models/PropertyCategory');
const Settings = require('../models/Settings');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { escapeRegex } = require('../utils/sanitize');
const {
  ALLOWED_DOCUMENT_TYPES,
  ALLOWED_IMAGE_TYPES,
  validateUploadedFile,
  safeDeleteFile,
} = require('../utils/fileSecurity');
const { notifyAdmins, notifyUser } = require('../services/notificationService');

const PUBLIC_VISIBILITY_FILTER = {
  approvalStatus: 'Approved',
  publicationStatus: 'Published',
};

const cleanupMixedFiles = (files = {}) => {
  Object.values(files).forEach((arr) => {
    if (Array.isArray(arr)) arr.forEach((f) => safeDeleteFile(f.path));
  });
};

const buildUniqueSlug = async (title) => {
  const base = slugify(title || 'property', { lower: true, strict: true }).slice(0, 70);
  const rand = Math.random().toString(36).slice(2, 7);
  const candidate = `${base}-${rand}`;
  const exists = await Property.exists({ slug: candidate });
  return exists ? `${candidate}-${Date.now().toString(36)}` : candidate;
};

const parseArrayField = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch (_err) {
      return value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    }
  }
  return [];
};

const listPublicProperties = asyncHandler(async (req, res) => {
  const {
    purpose,
    category,
    city,
    state,
    locality,
    q,
    minPrice,
    maxPrice,
    minArea,
    maxArea,
    bedrooms,
    furnishing,
    constructionStatus,
    availability,
    amenities,
    verifiedOnly,
    featured,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { ...PUBLIC_VISIBILITY_FILTER };

  if (purpose) filter.listingPurpose = purpose;
  if (category) {
    if (/^[0-9a-fA-F]{24}$/.test(category)) {
      filter.category = category;
    } else {
      const catDoc = await PropertyCategory.findOne({ slug: String(category).toLowerCase() });
      if (catDoc) {
        filter.category = catDoc._id;
      } else {
        filter.category = null;
      }
    }
  }
  if (city) filter['location.city'] = { $regex: new RegExp(escapeRegex(city), 'i') };
  if (state) filter['location.state'] = { $regex: new RegExp(escapeRegex(state), 'i') };
  if (locality) filter['location.locality'] = { $regex: new RegExp(escapeRegex(locality), 'i') };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [
      { title: rx },
      { 'location.city': rx },
      { 'location.locality': rx },
      { 'location.state': rx },
      { description: rx },
    ];
  }
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice && Number(minPrice) >= 0) filter.price.$gte = Number(minPrice);
    if (maxPrice && Number(maxPrice) > 0) filter.price.$lte = Number(maxPrice);
  }
  if (minArea || maxArea) {
    filter['specs.area'] = {};
    if (minArea && Number(minArea) >= 0) filter['specs.area'].$gte = Number(minArea);
    if (maxArea && Number(maxArea) > 0) filter['specs.area'].$lte = Number(maxArea);
  }
  if (bedrooms) {
    if (bedrooms === '4+') {
      filter['specs.bedrooms'] = { $gte: 4 };
    } else if (Number.isFinite(Number(bedrooms))) {
      filter['specs.bedrooms'] = Number(bedrooms);
    }
  }
  if (furnishing) filter['specs.furnishingStatus'] = furnishing;
  if (constructionStatus) filter['specs.constructionStatus'] = constructionStatus;
  if (availability) filter.availabilityStatus = availability;
  if (verifiedOnly === 'true') filter.isVerifiedListing = true;
  if (featured === 'true') filter.isFeatured = true;
  if (amenities) {
    const arr = parseArrayField(amenities);
    if (arr.length) filter.amenities = { $all: arr };
  }

  let sortSpec = { createdAt: -1 };
  if (sort === 'price_asc') sortSpec = { price: 1 };
  if (sort === 'price_desc') sortSpec = { price: -1 };
  if (sort === 'featured') sortSpec = { isFeatured: -1, createdAt: -1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [properties, total] = await Promise.all([
    Property.find(filter)
      .select('-privateDocuments -verificationHistory')
      .populate('category', 'name slug group icon hasBedrooms hasFloorDetails hasFurnishing')
      .sort(sortSpec)
      .skip(skip)
      .limit(limitNum),
    Property.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Properties retrieved.',
    { properties },
    {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    }
  );
});

const getFeaturedProperties = asyncHandler(async (req, res) => {
  const limit = Math.min(12, Math.max(1, Number(req.query.limit) || 6));
  const properties = await Property.find({ ...PUBLIC_VISIBILITY_FILTER, isFeatured: true })
    .select('-privateDocuments -verificationHistory')
    .populate('category', 'name slug group icon hasBedrooms')
    .sort({ updatedAt: -1 })
    .limit(limit);

  return sendSuccess(res, 200, 'Featured properties retrieved.', { properties });
});

const searchSuggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    return sendSuccess(res, 200, 'Suggestions retrieved.', { suggestions: [] });
  }
  const rx = new RegExp(escapeRegex(q), 'i');

  const matches = await Property.find({
    ...PUBLIC_VISIBILITY_FILTER,
    $or: [{ title: rx }, { 'location.city': rx }, { 'location.locality': rx }],
  })
    .select('title slug location.city location.locality listingPurpose price')
    .limit(8);

  const citySet = new Set();
  const suggestions = [];

  matches.forEach((p) => {
    const cityKey = `${p.location.city}`;
    if (rx.test(cityKey) && !citySet.has(cityKey)) {
      citySet.add(cityKey);
      suggestions.push({ type: 'city', label: p.location.city, value: p.location.city });
    }
    suggestions.push({
      type: 'property',
      label: p.title,
      subtitle: `${p.location.locality ? `${p.location.locality}, ` : ''}${p.location.city}`,
      slug: p.slug,
    });
  });

  return sendSuccess(res, 200, 'Suggestions retrieved.', { suggestions: suggestions.slice(0, 8) });
});

const getPropertyBySlug = asyncHandler(async (req, res) => {
  const property = await Property.findOne({
    slug: req.params.slug.toLowerCase(),
    ...PUBLIC_VISIBILITY_FILTER,
  })
    .select('-privateDocuments -verificationHistory')
    .populate('category', 'name slug group icon hasBedrooms hasFloorDetails hasFurnishing')
    .populate('owner', 'fullName ownerType verificationStatus');

  if (!property) {
    throw new ApiError(404, 'Property not found or not publicly available.');
  }

  // Increment view count asynchronously without blocking response
  Property.updateOne({ _id: property._id }, { $inc: { viewsCount: 1 } }).catch(() => {});

  const related = await Property.find({
    ...PUBLIC_VISIBILITY_FILTER,
    _id: { $ne: property._id },
    $or: [
      { category: property.category?._id },
      { 'location.city': property.location.city },
    ],
  })
    .select('-privateDocuments -verificationHistory')
    .populate('category', 'name slug hasBedrooms')
    .sort({ isFeatured: -1, createdAt: -1 })
    .limit(4);

  return sendSuccess(res, 200, 'Property details retrieved.', {
    property,
    relatedProperties: related,
  });
});

const getMyListings = asyncHandler(async (req, res) => {
  const properties = await Property.find({ owner: req.user._id })
    .populate('category', 'name slug group')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, 'Your listings retrieved.', { properties });
});

const getMyListingById = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id).populate('category', 'name slug group hasBedrooms hasFloorDetails hasFurnishing');
  if (!property) throw new ApiError(404, 'Property not found.');
  if (String(property.owner) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to access this listing.');
  }
  return sendSuccess(res, 200, 'Listing retrieved.', { property });
});

const createOwnerProperty = asyncHandler(async (req, res) => {
  const files = req.files || {};
  try {
    const {
      title,
      category,
      listingPurpose,
      description,
      price,
      negotiable,
      address,
      city,
      state,
      locality,
      pinCode,
      lat,
      lng,
      area,
      areaUnit,
      carpetArea,
      builtUpArea,
      plotArea,
      bedrooms,
      bathrooms,
      balconies,
      floorNumber,
      totalFloors,
      furnishingStatus,
      facing,
      constructionStatus,
      parking,
      possessionDate,
      reraNumber,
      amenities,
      nearbyFacilities,
      videoUrl,
      coverIndex,
      ownershipDeclaration,
    } = req.body;

    if (!title || !category || !listingPurpose || !description || !price || !address || !city || !state || !area) {
      cleanupMixedFiles(files);
      throw new ApiError(400, 'Please fill in all mandatory property fields.');
    }

    if (ownershipDeclaration !== true && ownershipDeclaration !== 'true') {
      cleanupMixedFiles(files);
      throw new ApiError(400, 'Ownership or authorization declaration is mandatory.');
    }

    const imageFiles = files.images || [];
    const docFiles = files.ownershipDocuments || [];

    if (docFiles.length === 0) {
      cleanupMixedFiles(files);
      throw new ApiError(400, 'At least one property ownership document is mandatory for owner submissions.');
    }

    for (const img of imageFiles) {
      const check = await validateUploadedFile(img, ALLOWED_IMAGE_TYPES);
      if (!check.valid) {
        cleanupMixedFiles(files);
        throw new ApiError(400, check.reason);
      }
    }
    for (const doc of docFiles) {
      const check = await validateUploadedFile(doc, ALLOWED_DOCUMENT_TYPES);
      if (!check.valid) {
        cleanupMixedFiles(files);
        throw new ApiError(400, check.reason);
      }
    }

    const catDoc = await PropertyCategory.findById(category);
    if (!catDoc) {
      cleanupMixedFiles(files);
      throw new ApiError(400, 'Selected property category does not exist.');
    }

    const coverIdx = Math.max(0, Number(coverIndex) || 0);
    const images = imageFiles.map((img, i) => ({
      url: `/uploads/properties/${img.filename}`,
      storedName: img.filename,
      isCover: i === coverIdx,
      order: i,
      isExternal: false,
    }));

    const privateDocuments = docFiles.map((doc) => ({
      documentType: 'Ownership Document',
      originalName: doc.originalname,
      storedName: doc.filename,
      mimeType: doc.mimetype,
      sizeBytes: doc.size,
    }));

    const slug = await buildUniqueSlug(title);

    const property = await Property.create({
      slug,
      title: String(title).trim(),
      description: String(description).trim(),
      category: catDoc._id,
      owner: req.user._id,
      createdBy: req.user._id,
      listingPurpose,
      price: Number(price),
      negotiable: negotiable === true || negotiable === 'true',
      location: {
        address: String(address).trim(),
        city: String(city).trim(),
        state: String(state).trim(),
        locality: String(locality || '').trim(),
        pinCode: String(pinCode || '').trim(),
        coordinates: {
          lat: lat ? Number(lat) : null,
          lng: lng ? Number(lng) : null,
        },
      },
      specs: {
        area: Number(area),
        areaUnit: areaUnit || 'Sq. Ft.',
        carpetArea: carpetArea ? Number(carpetArea) : null,
        builtUpArea: builtUpArea ? Number(builtUpArea) : null,
        plotArea: plotArea ? Number(plotArea) : null,
        bedrooms: bedrooms !== undefined && bedrooms !== '' ? Number(bedrooms) : null,
        bathrooms: bathrooms !== undefined && bathrooms !== '' ? Number(bathrooms) : null,
        balconies: balconies !== undefined && balconies !== '' ? Number(balconies) : null,
        floorNumber: String(floorNumber || ''),
        totalFloors: String(totalFloors || ''),
        furnishingStatus: furnishingStatus || 'N/A',
        facing: facing || '',
        parking: String(parking || ''),
        constructionStatus: constructionStatus || 'Ready to Move',
        possessionDate: String(possessionDate || ''),
        reraNumber: String(reraNumber || ''),
      },
      amenities: parseArrayField(amenities),
      nearbyFacilities: parseArrayField(nearbyFacilities),
      images,
      videoUrl: String(videoUrl || '').trim(),
      privateDocuments,
      ownershipDeclaration: true,
      approvalStatus: 'Pending Approval',
      publicationStatus: 'Unpublished',
      availabilityStatus:
        constructionStatus === 'Under Construction' ? 'Under Construction' : 'Available',
      isVerifiedListing: false,
      verificationHistory: [
        {
          action: 'Submitted for Approval',
          reason: 'Submitted by verified property owner.',
          by: req.user._id,
          timestamp: new Date(),
        },
      ],
    });

    await notifyUser({
      recipient: req.user._id,
      recipientEmail: req.user.email,
      title: 'Property Submitted for Review',
      message: `Your listing "${property.title}" has been submitted and is pending administrative approval.`,
      type: 'property_submission',
      link: '/my-listings',
      sendMail: true,
    });

    await notifyAdmins({
      title: 'New Property Approval Request',
      message: `${req.user.fullName} submitted "${property.title}" (${property.listingPurpose}) for approval.`,
      type: 'property_submission',
      link: '/admin/property-approvals',
    });

    return sendSuccess(
      res,
      201,
      'Property submitted successfully and is pending administrative approval.',
      { property: { ...property.toObject(), privateDocuments: undefined } }
    );
  } catch (err) {
    cleanupMixedFiles(files);
    throw err;
  }
});

const updateOwnerProperty = asyncHandler(async (req, res) => {
  const files = req.files || {};
  try {
    const property = await Property.findById(req.params.id).select('+privateDocuments');
    if (!property) {
      cleanupMixedFiles(files);
      throw new ApiError(404, 'Property not found.');
    }

    if (String(property.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      cleanupMixedFiles(files);
      throw new ApiError(403, 'You cannot edit another owner’s property.');
    }

    const body = req.body;
    const wasPublished = property.publicationStatus === 'Published';

    if (body.title) property.title = String(body.title).trim();
    if (body.description) property.description = String(body.description).trim();
    if (body.listingPurpose) property.listingPurpose = body.listingPurpose;
    if (body.price) property.price = Number(body.price);
    if (body.negotiable !== undefined) {
      property.negotiable = body.negotiable === true || body.negotiable === 'true';
    }
    if (body.category) property.category = body.category;

    if (body.address) property.location.address = String(body.address).trim();
    if (body.city) property.location.city = String(body.city).trim();
    if (body.state) property.location.state = String(body.state).trim();
    if (body.locality !== undefined) property.location.locality = String(body.locality).trim();
    if (body.pinCode !== undefined) property.location.pinCode = String(body.pinCode).trim();

    if (body.area) property.specs.area = Number(body.area);
    if (body.areaUnit) property.specs.areaUnit = body.areaUnit;
    if (body.bedrooms !== undefined && body.bedrooms !== '') property.specs.bedrooms = Number(body.bedrooms);
    if (body.bathrooms !== undefined && body.bathrooms !== '') property.specs.bathrooms = Number(body.bathrooms);
    if (body.balconies !== undefined && body.balconies !== '') property.specs.balconies = Number(body.balconies);
    if (body.furnishingStatus) property.specs.furnishingStatus = body.furnishingStatus;
    if (body.constructionStatus) property.specs.constructionStatus = body.constructionStatus;
    if (body.facing !== undefined) property.specs.facing = body.facing;
    if (body.parking !== undefined) property.specs.parking = body.parking;
    if (body.possessionDate !== undefined) property.specs.possessionDate = body.possessionDate;
    if (body.reraNumber !== undefined) property.specs.reraNumber = body.reraNumber;
    if (body.amenities) property.amenities = parseArrayField(body.amenities);
    if (body.nearbyFacilities) property.nearbyFacilities = parseArrayField(body.nearbyFacilities);
    if (body.videoUrl !== undefined) property.videoUrl = body.videoUrl;

    if (body.requestedStatusChange === 'Sold' || body.requestedStatusChange === 'Rented') {
      property.requestedStatusChange = body.requestedStatusChange;
    }

    const imageFiles = files.images || [];
    for (const img of imageFiles) {
      const check = await validateUploadedFile(img, ALLOWED_IMAGE_TYPES);
      if (!check.valid) {
        cleanupMixedFiles(files);
        throw new ApiError(400, check.reason);
      }
      property.images.push({
        url: `/uploads/properties/${img.filename}`,
        storedName: img.filename,
        isCover: property.images.length === 0,
        order: property.images.length,
        isExternal: false,
      });
    }

    const docFiles = files.ownershipDocuments || [];
    for (const doc of docFiles) {
      const check = await validateUploadedFile(doc, ALLOWED_DOCUMENT_TYPES);
      if (!check.valid) {
        cleanupMixedFiles(files);
        throw new ApiError(400, check.reason);
      }
      property.privateDocuments.push({
        documentType: 'Ownership Document',
        originalName: doc.originalname,
        storedName: doc.filename,
        mimeType: doc.mimetype,
        sizeBytes: doc.size,
      });
    }

    // Material edits to published owner properties require admin re-approval
    const settings = await Settings.findOne({ key: 'platform_settings' });
    const requireReapproval = !settings || settings.requireReapprovalOnEdit !== false;
    if (wasPublished && requireReapproval && req.user.role !== 'admin') {
      property.approvalStatus = 'Pending Approval';
      property.publicationStatus = 'Unpublished';
      property.verificationHistory.push({
        action: 'Re-approval Required',
        reason: 'Owner updated a published listing.',
        by: req.user._id,
        timestamp: new Date(),
      });
    }

    await property.save();

    return sendSuccess(
      res,
      200,
      wasPublished && requireReapproval && req.user.role !== 'admin'
        ? 'Listing updated and submitted for admin re-approval.'
        : 'Listing updated successfully.',
      { property: { ...property.toObject(), privateDocuments: undefined } }
    );
  } catch (err) {
    cleanupMixedFiles(files);
    throw err;
  }
});

const resubmitProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);
  if (!property) throw new ApiError(404, 'Property not found.');
  if (String(property.owner) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to resubmit this property.');
  }

  property.approvalStatus = 'Pending Approval';
  property.publicationStatus = 'Unpublished';
  property.rejectionReason = '';
  property.verificationHistory.push({
    action: 'Resubmitted',
    reason: req.body?.note || 'Resubmitted by owner after edits.',
    by: req.user._id,
    timestamp: new Date(),
  });
  await property.save();

  await notifyAdmins({
    title: 'Property Resubmitted for Approval',
    message: `${req.user.fullName} resubmitted "${property.title}" for review.`,
    type: 'property_submission',
    link: '/admin/property-approvals',
  });

  return sendSuccess(res, 200, 'Property resubmitted for admin approval.', { property });
});

const deleteOwnerProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);
  if (!property) throw new ApiError(404, 'Property not found.');
  if (String(property.owner) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to remove this listing.');
  }

  // Owners request removal; admins can archive/delete directly
  if (req.user.role !== 'admin') {
    property.removalRequested = true;
    property.removalReason = req.body?.reason || 'Removal requested by owner.';
    await property.save();

    await notifyAdmins({
      title: 'Listing Removal Requested',
      message: `${req.user.fullName} requested removal of "${property.title}".`,
      type: 'property_moderation',
      link: '/admin/properties',
    });

    return sendSuccess(res, 200, 'Listing removal request sent to administrator.');
  }

  property.publicationStatus = 'Archived';
  await property.save();
  return sendSuccess(res, 200, 'Property archived.');
});

module.exports = {
  listPublicProperties,
  getFeaturedProperties,
  searchSuggestions,
  getPropertyBySlug,
  getMyListings,
  getMyListingById,
  createOwnerProperty,
  updateOwnerProperty,
  resubmitProperty,
  deleteOwnerProperty,
  buildUniqueSlug,
};
