const fs = require('fs');
const slugify = require('slugify');
const User = require('../models/User');
const OwnerVerification = require('../models/OwnerVerification');
const Property = require('../models/Property');
const PropertyCategory = require('../models/PropertyCategory');
const SpecificationTemplate = require('../models/SpecificationTemplate');
const Location = require('../models/Location');
const Enquiry = require('../models/Enquiry');
const SiteVisit = require('../models/SiteVisit');
const Notification = require('../models/Notification');
const Banner = require('../models/Banner');
const Testimonial = require('../models/Testimonial');
const WebsiteContent = require('../models/WebsiteContent');
const Settings = require('../models/Settings');
const AuditLog = require('../models/AuditLog');
const RefreshSession = require('../models/RefreshSession');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { escapeRegex, csvEscape } = require('../utils/sanitize');
const {
  ALLOWED_IMAGE_TYPES,
  validateUploadedFile,
  safeDeleteFile,
  resolvePrivateDocumentPath,
} = require('../utils/fileSecurity');
const { notifyUser } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');
const { buildUniqueSlug } = require('./propertyController');

// ================= DASHBOARD =================
const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalCustomers,
    totalOwners,
    verifiedOwners,
    pendingOwnerApprovals,
    totalProperties,
    publishedProperties,
    pendingPropertyApprovals,
    propertiesForSale,
    propertiesForRent,
    soldProperties,
    rentedProperties,
    totalEnquiries,
    scheduledSiteVisits,
    categoryDist,
    statusDist,
    monthlyUsers,
    monthlyProperties,
    enquiryTrends,
    recentEnquiries,
    recentVerifications,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'owner' }),
    User.countDocuments({ role: 'owner', verificationStatus: 'Approved' }),
    OwnerVerification.countDocuments({ status: { $in: ['Pending', 'Under Review'] } }),
    Property.countDocuments(),
    Property.countDocuments({ approvalStatus: 'Approved', publicationStatus: 'Published' }),
    Property.countDocuments({ approvalStatus: { $in: ['Pending Approval', 'Under Review'] } }),
    Property.countDocuments({ listingPurpose: 'For Sale' }),
    Property.countDocuments({ listingPurpose: { $in: ['For Rent', 'For Lease'] } }),
    Property.countDocuments({ availabilityStatus: 'Sold' }),
    Property.countDocuments({ availabilityStatus: 'Rented' }),
    Enquiry.countDocuments(),
    SiteVisit.countDocuments({ status: { $in: ['Pending', 'Confirmed', 'Rescheduled'] } }),
    Property.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'propertycategories',
          localField: '_id',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      { $project: { name: { $ifNull: ['$cat.name', 'Uncategorized'] }, count: 1 } },
      { $sort: { count: -1 } },
    ]),
    Property.aggregate([{ $group: { _id: '$approvalStatus', count: { $sum: 1 } } }]),
    User.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Property.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Enquiry.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),
    Enquiry.find()
      .populate('property', 'title slug')
      .sort({ createdAt: -1 })
      .limit(5),
    OwnerVerification.find()
      .populate('user', 'fullName email userCode ownerType')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  return sendSuccess(res, 200, 'Dashboard analytics retrieved.', {
    stats: {
      totalUsers,
      totalCustomers,
      totalOwners,
      verifiedOwners,
      pendingOwnerApprovals,
      totalProperties,
      publishedProperties,
      pendingPropertyApprovals,
      propertiesForSale,
      propertiesForRent,
      soldProperties,
      rentedProperties,
      totalEnquiries,
      scheduledSiteVisits,
    },
    charts: {
      categoryDistribution: categoryDist,
      propertyStatusDistribution: statusDist.map((s) => ({ name: s._id || 'Unknown', count: s.count })),
      monthlyUsers: monthlyUsers.map((m) => ({ month: m._id, count: m.count })),
      monthlyProperties: monthlyProperties.map((m) => ({ month: m._id, count: m.count })),
      enquiryTrends: enquiryTrends.map((e) => ({ name: e._id, count: e.count })),
    },
    recentEnquiries,
    recentVerifications,
  });
});

// ================= USERS =================
const listUsers = asyncHandler(async (req, res) => {
  const { role, status, verificationStatus, q, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.accountStatus = status;
  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ fullName: rx }, { email: rx }, { mobile: rx }, { userCode: rx }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const propCounts = await Property.aggregate([
    { $match: { owner: { $in: userIds } } },
    { $group: { _id: '$owner', count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(propCounts.map((c) => [String(c._id), c.count]));

  const data = users.map((u) => ({
    ...u.toSafeJSON(),
    totalSubmittedProperties: countMap[String(u._id)] || 0,
  }));

  return sendSuccess(
    res,
    200,
    'Users retrieved.',
    { users: data },
    { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 }
  );
});

const getUserDetails = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-passwordHash');
  if (!user) throw new ApiError(404, 'User not found.');

  const [verification, properties, enquiries] = await Promise.all([
    OwnerVerification.findOne({ user: user._id }),
    Property.find({ owner: user._id }).populate('category', 'name').sort({ createdAt: -1 }),
    Enquiry.find({ $or: [{ user: user._id }, { email: user.email }] })
      .populate('property', 'title slug')
      .sort({ createdAt: -1 }),
  ]);

  return sendSuccess(res, 200, 'User details retrieved.', {
    user: user.toSafeJSON(),
    verification,
    properties,
    enquiries,
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { accountStatus, reason = '' } = req.body;
  if (!['active', 'suspended'].includes(accountStatus)) {
    throw new ApiError(400, 'Invalid account status.');
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (user.role === 'admin' && String(user._id) === String(req.admin._id)) {
    throw new ApiError(400, 'You cannot suspend your own administrator account.');
  }

  user.accountStatus = accountStatus;
  user.suspendedReason = accountStatus === 'suspended' ? reason : '';
  if (accountStatus === 'suspended' && user.role === 'owner') {
    user.verificationStatus = 'Suspended';
  } else if (accountStatus === 'active' && user.role === 'owner' && user.verificationStatus === 'Suspended') {
    const ver = await OwnerVerification.findOne({ user: user._id });
    user.verificationStatus = ver?.status === 'Suspended' ? 'Approved' : ver?.status || 'Pending';
  }
  await user.save();

  if (accountStatus === 'suspended') {
    await RefreshSession.updateMany({ user: user._id }, { isRevoked: true });
  }

  await logAudit({
    req,
    action: accountStatus === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
    targetModel: 'User',
    targetId: user._id,
    details: { reason },
  });

  await notifyUser({
    recipient: user._id,
    recipientEmail: user.email,
    title: accountStatus === 'suspended' ? 'Account Suspended' : 'Account Reactivated',
    message:
      accountStatus === 'suspended'
        ? `Your account has been suspended. ${reason ? `Reason: ${reason}` : ''}`
        : 'Your account has been reactivated. You may now sign in normally.',
    type: 'account',
    sendMail: true,
  });

  return sendSuccess(res, 200, `User account ${accountStatus}.`, { user: user.toSafeJSON() });
});

// ================= OWNER VERIFICATIONS =================
const listOwnerVerifications = asyncHandler(async (req, res) => {
  const { status, q, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

  let records = await OwnerVerification.find(filter)
    .populate('user', 'fullName email mobile userCode accountStatus verificationStatus ownerType createdAt')
    .populate('reviewedBy', 'fullName email')
    .sort({ updatedAt: -1 });

  if (q) {
    const term = String(q).toLowerCase();
    records = records.filter(
      (r) =>
        r.user?.fullName?.toLowerCase().includes(term) ||
        r.user?.email?.toLowerCase().includes(term) ||
        r.ownerType?.toLowerCase().includes(term)
    );
  }

  const total = records.length;
  const paged = records.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  return sendSuccess(
    res,
    200,
    'Owner verifications retrieved.',
    { verifications: paged },
    { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 }
  );
});

const getOwnerVerificationById = asyncHandler(async (req, res) => {
  const record = await OwnerVerification.findById(req.params.id)
    .populate('user', 'fullName email mobile userCode accountStatus verificationStatus ownerType createdAt')
    .populate('reviewedBy', 'fullName email')
    .populate('history.admin', 'fullName email');

  if (!record) throw new ApiError(404, 'Verification request not found.');
  return sendSuccess(res, 200, 'Verification details retrieved.', { verification: record });
});

const decideOwnerVerification = (action) =>
  asyncHandler(async (req, res) => {
    const { reason = '', adminNote = '' } = req.body;
    if ((action === 'Rejected' || action === 'Resubmission Required') && !String(reason).trim()) {
      throw new ApiError(400, `A reason is required when marking a verification as ${action}.`);
    }

    const record = await OwnerVerification.findById(req.params.id).populate('user');
    if (!record) throw new ApiError(404, 'Verification record not found.');

    record.status = action;
    record.adminNote = adminNote;
    record.rejectionReason = action === 'Approved' ? '' : reason;
    record.reviewedBy = req.admin._id;
    record.reviewedAt = new Date();
    record.history.push({
      action,
      reason: reason || adminNote || `Status updated to ${action}`,
      admin: req.admin._id,
      timestamp: new Date(),
    });
    await record.save();

    if (record.user) {
      await User.findByIdAndUpdate(record.user._id, {
        verificationStatus: action,
      });

      await notifyUser({
        recipient: record.user._id,
        recipientEmail: record.user.email,
        title: `Owner Verification ${action}`,
        message:
          action === 'Approved'
            ? 'Congratulations! Your property owner account has been verified. You can now submit properties for listing.'
            : `Your owner verification status is now "${action}". Reason: ${reason}`,
        type: 'owner_verification',
        link: action === 'Approved' ? '/list-property' : '/verification-status',
        sendMail: true,
      });
    }

    await logAudit({
      req,
      action: `OWNER_VERIFICATION_${action.toUpperCase().replace(/\s+/g, '_')}`,
      targetModel: 'OwnerVerification',
      targetId: record._id,
      details: { userId: record.user?._id, reason },
    });

    return sendSuccess(res, 200, `Owner verification marked as ${action}.`, {
      verification: record,
    });
  });

const streamOwnerDocument = asyncHandler(async (req, res) => {
  const record = await OwnerVerification.findById(req.params.id);
  if (!record) throw new ApiError(404, 'Verification record not found.');
  const doc = record.documents.id(req.params.docId);
  if (!doc) throw new ApiError(404, 'Document not found.');

  const fullPath = resolvePrivateDocumentPath(doc.storedName);
  if (!fullPath || !fs.existsSync(fullPath)) {
    throw new ApiError(404, 'Document file not found on disk.');
  }

  await logAudit({
    req,
    action: 'ADMIN_VIEW_OWNER_DOCUMENT',
    targetModel: 'OwnerVerification',
    targetId: record._id,
    details: { docCategory: doc.docCategory, docId: doc._id },
  });

  res.setHeader('Content-Type', doc.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName)}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(fullPath);
});

const streamPropertyDocument = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id).select('+privateDocuments');
  if (!property) throw new ApiError(404, 'Property not found.');
  const doc = property.privateDocuments.id(req.params.docId);
  if (!doc) throw new ApiError(404, 'Document not found.');

  const fullPath = resolvePrivateDocumentPath(doc.storedName);
  if (!fullPath || !fs.existsSync(fullPath)) {
    throw new ApiError(404, 'Document file not found on disk.');
  }

  await logAudit({
    req,
    action: 'ADMIN_VIEW_PROPERTY_DOCUMENT',
    targetModel: 'Property',
    targetId: property._id,
    details: { docId: doc._id },
  });

  res.setHeader('Content-Type', doc.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName)}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  return res.sendFile(fullPath);
});

// ================= PROPERTIES =================
const listAdminProperties = asyncHandler(async (req, res) => {
  const {
    approvalStatus,
    publicationStatus,
    availabilityStatus,
    listingPurpose,
    isFeatured,
    removalRequested,
    q,
    page = 1,
    limit = 20,
  } = req.query;

  const filter = {};
  if (approvalStatus) filter.approvalStatus = approvalStatus;
  if (publicationStatus) filter.publicationStatus = publicationStatus;
  if (availabilityStatus) filter.availabilityStatus = availabilityStatus;
  if (listingPurpose) filter.listingPurpose = listingPurpose;
  if (isFeatured === 'true') filter.isFeatured = true;
  if (removalRequested === 'true') filter.removalRequested = true;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { propertyCode: rx }, { 'location.city': rx }, { 'location.locality': rx }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const [properties, total] = await Promise.all([
    Property.find(filter)
      .select('+privateDocuments')
      .populate('category', 'name slug group')
      .populate('owner', 'fullName email ownerType verificationStatus')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Property.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Admin properties retrieved.',
    { properties },
    { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 }
  );
});

const getAdminPropertyById = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id)
    .select('+privateDocuments')
    .populate('category', 'name slug group hasBedrooms hasFloorDetails hasFurnishing')
    .populate('specificationTemplate', 'name slug sections extraSpecifications extraNote')
    .populate('owner', 'fullName email mobile ownerType verificationStatus');
  if (!property) throw new ApiError(404, 'Property not found.');
  return sendSuccess(res, 200, 'Property retrieved.', { property });
});

const parseArr = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  try {
    const p = JSON.parse(val);
    if (Array.isArray(p)) return p.map((v) => String(v).trim()).filter(Boolean);
  } catch (_err) {
    // fallback to comma split
  }
  return String(val)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
};

const createAdminProperty = asyncHandler(async (req, res) => {
  const files = req.files || {};
  const imageFiles = files.images || [];
  try {
    for (const img of imageFiles) {
      const check = await validateUploadedFile(img, ALLOWED_IMAGE_TYPES);
      if (!check.valid) throw new ApiError(400, check.reason);
    }

    const body = req.body;
    const catDoc = await PropertyCategory.findById(body.category);
    if (!catDoc) throw new ApiError(400, 'Invalid property category.');

    const images = imageFiles.map((img, i) => ({
      url: `/uploads/properties/${img.filename}`,
      storedName: img.filename,
      isCover: i === 0,
      order: i,
      isExternal: false,
    }));

    if (body.imageUrls) {
      const urls = parseArr(body.imageUrls);
      urls.forEach((url, idx) => {
        if (/^https?:\/\//i.test(url) || url.startsWith('/')) {
          images.push({
            url,
            isCover: images.length === 0 && idx === 0,
            order: images.length,
            isExternal: true,
          });
        }
      });
    }

    const slug = await buildUniqueSlug(body.title);
    const shouldPublish = body.publishImmediately === true || body.publishImmediately === 'true';

    const property = await Property.create({
      slug,
      title: String(body.title).trim(),
      description: String(body.description).trim(),
      category: catDoc._id,
      owner: body.owner || null,
      createdBy: req.admin._id,
      listingPurpose: body.listingPurpose,
      price: Number(body.price),
      negotiable: body.negotiable === true || body.negotiable === 'true',
      location: {
        address: String(body.address).trim(),
        city: String(body.city).trim(),
        state: String(body.state).trim(),
        locality: String(body.locality || '').trim(),
        pinCode: String(body.pinCode || '').trim(),
        coordinates: {
          lat: body.lat ? Number(body.lat) : null,
          lng: body.lng ? Number(body.lng) : null,
        },
      },
      specs: {
        area: Number(body.area),
        areaUnit: body.areaUnit || 'Sq. Ft.',
        carpetArea: body.carpetArea ? Number(body.carpetArea) : null,
        builtUpArea: body.builtUpArea ? Number(body.builtUpArea) : null,
        plotArea: body.plotArea ? Number(body.plotArea) : null,
        bedrooms: body.bedrooms !== undefined && body.bedrooms !== '' ? Number(body.bedrooms) : null,
        bathrooms: body.bathrooms !== undefined && body.bathrooms !== '' ? Number(body.bathrooms) : null,
        balconies: body.balconies !== undefined && body.balconies !== '' ? Number(body.balconies) : null,
        floorNumber: String(body.floorNumber || ''),
        totalFloors: String(body.totalFloors || ''),
        furnishingStatus: body.furnishingStatus || 'N/A',
        facing: body.facing || '',
        parking: String(body.parking || ''),
        constructionStatus: body.constructionStatus || 'Ready to Move',
        possessionDate: String(body.possessionDate || ''),
        reraNumber: String(body.reraNumber || ''),
      },
      amenities: parseArr(body.amenities),
      nearbyFacilities: parseArr(body.nearbyFacilities),
      images,
      videoUrl: String(body.videoUrl || ''),
      approvalStatus: 'Approved',
      publicationStatus: shouldPublish ? 'Published' : 'Unpublished',
      availabilityStatus: body.availabilityStatus || 'Available',
      isFeatured: body.isFeatured === true || body.isFeatured === 'true',
      isVerifiedListing: body.isVerifiedListing !== 'false' && body.isVerifiedListing !== false,
      publishedAt: shouldPublish ? new Date() : null,
      verificationHistory: [
        {
          action: shouldPublish ? 'Created & Published by Admin' : 'Created by Admin',
          reason: '',
          by: req.admin._id,
          timestamp: new Date(),
        },
      ],
    });

    await logAudit({
      req,
      action: 'ADMIN_CREATE_PROPERTY',
      targetModel: 'Property',
      targetId: property._id,
      details: { title: property.title, published: shouldPublish },
    });

    return sendSuccess(res, 201, 'Property created successfully.', { property });
  } catch (err) {
    imageFiles.forEach((f) => safeDeleteFile(f.path));
    throw err;
  }
});

const updateAdminProperty = asyncHandler(async (req, res) => {
  const files = req.files || {};
  const imageFiles = files.images || [];
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      imageFiles.forEach((f) => safeDeleteFile(f.path));
      throw new ApiError(404, 'Property not found.');
    }

    const body = req.body;
    if (body.title) property.title = String(body.title).trim();
    if (body.projectName !== undefined) property.projectName = String(body.projectName).trim();
    if (body.description) property.description = String(body.description).trim();
    if (body.category) property.category = body.category;
    if (body.listingPurpose) property.listingPurpose = body.listingPurpose;
    if (body.price !== undefined) {
      property.price = body.price === '' || body.price === null ? null : Number(body.price);
    }
    if (body.negotiable !== undefined) {
      property.negotiable = body.negotiable === true || body.negotiable === 'true';
    }
    if (body.availabilityStatus) {
      property.availabilityStatus = body.availabilityStatus;
      property.requestedStatusChange = '';
    }
    if (body.isFeatured !== undefined) {
      property.isFeatured = body.isFeatured === true || body.isFeatured === 'true';
    }
    if (body.isVerifiedListing !== undefined) {
      property.isVerifiedListing = body.isVerifiedListing === true || body.isVerifiedListing === 'true';
    }
    if (body.transactionNote !== undefined) property.transactionNote = body.transactionNote;

    if (body.address !== undefined) property.location.address = String(body.address).trim();
    if (body.city !== undefined) property.location.city = String(body.city).trim();
    if (body.state !== undefined) property.location.state = String(body.state).trim();
    if (body.locality !== undefined) property.location.locality = String(body.locality).trim();
    if (body.pinCode !== undefined) property.location.pinCode = String(body.pinCode).trim();

    if (body.area !== undefined) {
      property.specs.area = body.area === '' || body.area === null ? null : Number(body.area);
    }
    if (body.areaUnit) property.specs.areaUnit = body.areaUnit;
    if (body.bedrooms !== undefined) {
      property.specs.bedrooms = body.bedrooms === '' || body.bedrooms === null ? null : Number(body.bedrooms);
    }
    if (body.bathrooms !== undefined) {
      property.specs.bathrooms = body.bathrooms === '' || body.bathrooms === null ? null : Number(body.bathrooms);
    }
    if (body.balconies !== undefined) {
      property.specs.balconies = body.balconies === '' || body.balconies === null ? null : Number(body.balconies);
    }
    if (body.floorNumber !== undefined) property.specs.floorNumber = String(body.floorNumber);
    if (body.totalFloors !== undefined) property.specs.totalFloors = String(body.totalFloors);
    if (body.furnishingStatus) property.specs.furnishingStatus = body.furnishingStatus;
    if (body.constructionStatus) property.specs.constructionStatus = body.constructionStatus;
    if (body.facing !== undefined) property.specs.facing = body.facing;
    if (body.parking !== undefined) property.specs.parking = body.parking;
    if (body.possessionDate !== undefined) property.specs.possessionDate = body.possessionDate;
    if (body.reraNumber !== undefined) property.specs.reraNumber = body.reraNumber;
    if (body.amenities !== undefined) property.amenities = parseArr(body.amenities);
    if (body.nearbyFacilities !== undefined) property.nearbyFacilities = parseArr(body.nearbyFacilities);
    if (body.videoUrl !== undefined) property.videoUrl = body.videoUrl;

    // Structured specifications & template editing
    if (body.specificationTemplate !== undefined) {
      property.specificationTemplate = body.specificationTemplate || null;
    }
    if (body.structuredSpecifications !== undefined) {
      try {
        const parsed =
          typeof body.structuredSpecifications === 'string'
            ? JSON.parse(body.structuredSpecifications)
            : body.structuredSpecifications;
        if (Array.isArray(parsed)) {
          property.structuredSpecifications = parsed;
          property.specsCustomized = true;
        }
      } catch (_err) {
        // ignore invalid json
      }
    }
    if (body.extraSpecifications !== undefined) {
      property.extraSpecifications = parseArr(body.extraSpecifications);
      property.specsCustomized = true;
    }
    if (body.extraSpecificationsNote !== undefined) {
      property.extraSpecificationsNote = String(body.extraSpecificationsNote);
    }

    if (body.removeImageIds) {
      const toRemove = new Set(parseArr(body.removeImageIds));
      property.images = property.images.filter((img) => !toRemove.has(String(img._id)));
    }

    // Reorder existing images by array of image IDs
    if (body.imageOrder) {
      const orderIds = parseArr(body.imageOrder);
      if (orderIds.length) {
        const map = new Map(property.images.map((img) => [String(img._id), img]));
        const reordered = [];
        orderIds.forEach((oid, idx) => {
          const item = map.get(String(oid));
          if (item) {
            item.order = idx;
            reordered.push(item);
            map.delete(String(oid));
          }
        });
        for (const leftover of map.values()) {
          leftover.order = reordered.length;
          reordered.push(leftover);
        }
        property.images = reordered;
      }
    }

    if (body.coverImageId) {
      property.images.forEach((img) => {
        img.isCover = String(img._id) === String(body.coverImageId);
      });
    }

    for (const img of imageFiles) {
      const check = await validateUploadedFile(img, ALLOWED_IMAGE_TYPES);
      if (!check.valid) throw new ApiError(400, check.reason);
      property.images.push({
        url: `/uploads/properties/${img.filename}`,
        storedName: img.filename,
        isCover: property.images.length === 0,
        order: property.images.length,
        isExternal: false,
      });
    }

    if (body.imageUrls) {
      const urls = parseArr(body.imageUrls);
      urls.forEach((url) => {
        if (/^https?:\/\//i.test(url) || url.startsWith('/')) {
          property.images.push({
            url,
            isCover: property.images.length === 0,
            order: property.images.length,
            isExternal: true,
          });
        }
      });
    }

    if (property.images.length > 0 && !property.images.some((i) => i.isCover)) {
      property.images[0].isCover = true;
    }

    await property.save();

    await logAudit({
      req,
      action: 'ADMIN_UPDATE_PROPERTY',
      targetModel: 'Property',
      targetId: property._id,
      details: { title: property.title },
    });

    return sendSuccess(res, 200, 'Property updated successfully.', { property });
  } catch (err) {
    imageFiles.forEach((f) => safeDeleteFile(f.path));
    throw err;
  }
});

const deleteAdminProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);
  if (!property) throw new ApiError(404, 'Property not found.');

  if (req.query.hard === 'true') {
    await Property.deleteOne({ _id: property._id });
  } else {
    property.publicationStatus = 'Archived';
    property.removalRequested = false;
    await property.save();
  }

  await logAudit({
    req,
    action: req.query.hard === 'true' ? 'ADMIN_DELETE_PROPERTY' : 'ADMIN_ARCHIVE_PROPERTY',
    targetModel: 'Property',
    targetId: property._id,
    details: { title: property.title },
  });

  return sendSuccess(
    res,
    200,
    req.query.hard === 'true' ? 'Property deleted permanently.' : 'Property archived.'
  );
});

const approveProperty = asyncHandler(async (req, res) => {
  const { publish = true, isVerifiedListing = true, note = '' } = req.body || {};
  const property = await Property.findById(req.params.id).populate('owner');
  if (!property) throw new ApiError(404, 'Property not found.');

  property.approvalStatus = 'Approved';
  property.isVerifiedListing = Boolean(isVerifiedListing);
  property.rejectionReason = '';
  if (publish) {
    property.publicationStatus = 'Published';
    property.publishedAt = new Date();
  }
  property.verificationHistory.push({
    action: publish ? 'Approved & Published' : 'Approved',
    reason: note,
    by: req.admin._id,
    timestamp: new Date(),
  });
  await property.save();

  if (property.owner) {
    await notifyUser({
      recipient: property.owner._id,
      recipientEmail: property.owner.email,
      title: publish ? 'Property Approved & Published' : 'Property Approved',
      message: `Your property "${property.title}" has been approved${publish ? ' and is now live on Coxora Estate' : ''}.`,
      type: 'property_moderation',
      link: publish ? `/properties/${property.slug}` : '/my-listings',
      sendMail: true,
    });
  }

  await logAudit({
    req,
    action: 'ADMIN_APPROVE_PROPERTY',
    targetModel: 'Property',
    targetId: property._id,
    details: { publish, title: property.title },
  });

  return sendSuccess(res, 200, 'Property approved successfully.', { property });
});

const rejectProperty = asyncHandler(async (req, res) => {
  const { reason = '', status = 'Rejected' } = req.body || {};
  if (!String(reason).trim()) {
    throw new ApiError(400, 'Please provide a rejection or resubmission reason.');
  }
  const property = await Property.findById(req.params.id).populate('owner');
  if (!property) throw new ApiError(404, 'Property not found.');

  property.approvalStatus = status === 'Resubmission Required' ? 'Resubmission Required' : 'Rejected';
  property.publicationStatus = 'Unpublished';
  property.rejectionReason = String(reason).trim();
  property.verificationHistory.push({
    action: property.approvalStatus,
    reason: property.rejectionReason,
    by: req.admin._id,
    timestamp: new Date(),
  });
  await property.save();

  if (property.owner) {
    await notifyUser({
      recipient: property.owner._id,
      recipientEmail: property.owner.email,
      title: `Property ${property.approvalStatus}`,
      message: `Your listing "${property.title}" was marked as "${property.approvalStatus}". Reason: ${property.rejectionReason}`,
      type: 'property_moderation',
      link: '/my-listings',
      sendMail: true,
    });
  }

  await logAudit({
    req,
    action: 'ADMIN_REJECT_PROPERTY',
    targetModel: 'Property',
    targetId: property._id,
    details: { reason: property.rejectionReason, status: property.approvalStatus },
  });

  return sendSuccess(res, 200, `Property marked as ${property.approvalStatus}.`, { property });
});

const publishProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);
  if (!property) throw new ApiError(404, 'Property not found.');
  if (property.approvalStatus !== 'Approved') {
    throw new ApiError(400, 'Only approved properties can be published.');
  }
  property.publicationStatus = 'Published';
  property.publishedAt = new Date();
  await property.save();

  await logAudit({
    req,
    action: 'ADMIN_PUBLISH_PROPERTY',
    targetModel: 'Property',
    targetId: property._id,
  });

  return sendSuccess(res, 200, 'Property published.', { property });
});

const unpublishProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);
  if (!property) throw new ApiError(404, 'Property not found.');
  property.publicationStatus = 'Unpublished';
  await property.save();

  await logAudit({
    req,
    action: 'ADMIN_UNPUBLISH_PROPERTY',
    targetModel: 'Property',
    targetId: property._id,
  });

  return sendSuccess(res, 200, 'Property unpublished.', { property });
});

// ================= ENQUIRIES =================
const listAdminEnquiries = asyncHandler(async (req, res) => {
  const { status, type, q, page = 1, limit = 25 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (type) filter.type = type;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ fullName: rx }, { email: rx }, { mobile: rx }, { enquiryCode: rx }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 25));
  const [enquiries, total] = await Promise.all([
    Enquiry.find(filter)
      .populate('property', 'title slug propertyCode listingPurpose price')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Enquiry.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Enquiries retrieved.',
    { enquiries },
    { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 }
  );
});

const updateAdminEnquiry = asyncHandler(async (req, res) => {
  const { status, internalNotes } = req.body;
  const enquiry = await Enquiry.findById(req.params.id);
  if (!enquiry) throw new ApiError(404, 'Enquiry not found.');

  if (status) enquiry.status = status;
  if (internalNotes !== undefined) enquiry.internalNotes = internalNotes;
  enquiry.handledBy = req.admin._id;
  await enquiry.save();

  await logAudit({
    req,
    action: 'ADMIN_UPDATE_ENQUIRY',
    targetModel: 'Enquiry',
    targetId: enquiry._id,
    details: { status },
  });

  return sendSuccess(res, 200, 'Enquiry updated.', { enquiry });
});

const exportEnquiriesCsv = asyncHandler(async (_req, res) => {
  const enquiries = await Enquiry.find()
    .populate('property', 'title propertyCode')
    .sort({ createdAt: -1 });

  const header = [
    'Enquiry Code',
    'Date',
    'Type',
    'Full Name',
    'Email',
    'Mobile',
    'Property',
    'Preferred Contact',
    'Status',
    'Message',
  ].join(',');

  const rows = enquiries.map((e) =>
    [
      csvEscape(e.enquiryCode),
      csvEscape(e.createdAt.toISOString()),
      csvEscape(e.type),
      csvEscape(e.fullName),
      csvEscape(e.email),
      csvEscape(e.mobile),
      csvEscape(e.property?.title || 'General'),
      csvEscape(e.preferredContactMethod),
      csvEscape(e.status),
      csvEscape(e.message),
    ].join(',')
  );

  const csv = [header, ...rows].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="coxora-enquiries.csv"');
  return res.status(200).send(csv);
});

// ================= SITE VISITS =================
const listAdminSiteVisits = asyncHandler(async (req, res) => {
  const { status, q, page = 1, limit = 25 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ fullName: rx }, { email: rx }, { mobile: rx }, { visitCode: rx }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 25));
  const [siteVisits, total] = await Promise.all([
    SiteVisit.find(filter)
      .populate('property', 'title slug propertyCode location')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    SiteVisit.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Site visits retrieved.',
    { siteVisits },
    { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 }
  );
});

const updateAdminSiteVisit = asyncHandler(async (req, res) => {
  const { status, confirmedDate, confirmedTime, internalNotes } = req.body;
  const visit = await SiteVisit.findById(req.params.id).populate('property', 'title');
  if (!visit) throw new ApiError(404, 'Site visit not found.');

  if (status) visit.status = status;
  if (confirmedDate) visit.confirmedDate = new Date(confirmedDate);
  if (confirmedTime !== undefined) visit.confirmedTime = confirmedTime;
  if (internalNotes !== undefined) visit.internalNotes = internalNotes;
  visit.handledBy = req.admin._id;
  await visit.save();

  if (visit.user && status) {
    await notifyUser({
      recipient: visit.user,
      recipientEmail: visit.email,
      title: `Site Visit ${status}`,
      message: `Your site visit for "${visit.property?.title || 'property'}" has been updated to "${status}"${
        visit.confirmedDate ? ` for ${new Date(visit.confirmedDate).toDateString()} ${visit.confirmedTime}` : ''
      }.`,
      type: 'site_visit',
      link: '/my-site-visits',
      sendMail: true,
    });
  }

  await logAudit({
    req,
    action: 'ADMIN_UPDATE_SITE_VISIT',
    targetModel: 'SiteVisit',
    targetId: visit._id,
    details: { status },
  });

  return sendSuccess(res, 200, 'Site visit updated.', { siteVisit: visit });
});

// ================= CATEGORIES =================
const listAdminCategories = asyncHandler(async (_req, res) => {
  const categories = await PropertyCategory.find().sort({ sortOrder: 1, name: 1 });
  return sendSuccess(res, 200, 'Categories retrieved.', { categories });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, image, group, hasBedrooms, hasFloorDetails, hasFurnishing, sortOrder } = req.body;
  const slug = slugify(name, { lower: true, strict: true });
  const category = await PropertyCategory.create({
    name,
    slug,
    description,
    icon,
    image,
    group,
    hasBedrooms: hasBedrooms !== false,
    hasFloorDetails: hasFloorDetails !== false,
    hasFurnishing: hasFurnishing !== false,
    sortOrder: Number(sortOrder) || 0,
  });
  await logAudit({ req, action: 'ADMIN_CREATE_CATEGORY', targetModel: 'PropertyCategory', targetId: category._id });
  return sendSuccess(res, 201, 'Category created.', { category });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await PropertyCategory.findByIdAndUpdate(
    req.params.id,
    {
      ...req.body,
      ...(req.body.name ? { slug: slugify(req.body.name, { lower: true, strict: true }) } : {}),
    },
    { new: true, runValidators: true }
  );
  if (!category) throw new ApiError(404, 'Category not found.');
  return sendSuccess(res, 200, 'Category updated.', { category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const usedCount = await Property.countDocuments({ category: req.params.id });
  if (usedCount > 0) {
    throw new ApiError(400, `Cannot delete category because ${usedCount} properties reference it. Deactivate it instead.`);
  }
  await PropertyCategory.findByIdAndDelete(req.params.id);
  return sendSuccess(res, 200, 'Category deleted.');
});

// ================= LOCATIONS =================
const listAdminLocations = asyncHandler(async (_req, res) => {
  const locations = await Location.find().sort({ isFeatured: -1, city: 1 });
  return sendSuccess(res, 200, 'Locations retrieved.', { locations });
});

const createLocation = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    localities: parseArr(req.body.localities),
  };
  const location = await Location.create(payload);
  return sendSuccess(res, 201, 'Location created.', { location });
});

const updateLocation = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (payload.localities !== undefined) payload.localities = parseArr(payload.localities);
  const location = await Location.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
  if (!location) throw new ApiError(404, 'Location not found.');
  return sendSuccess(res, 200, 'Location updated.', { location });
});

const deleteLocation = asyncHandler(async (req, res) => {
  await Location.findByIdAndDelete(req.params.id);
  return sendSuccess(res, 200, 'Location deleted.');
});

// ================= BANNERS =================
const listAdminBanners = asyncHandler(async (_req, res) => {
  const banners = await Banner.find().sort({ sortOrder: 1, createdAt: -1 });
  return sendSuccess(res, 200, 'Banners retrieved.', { banners });
});

const createBanner = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (req.file) {
    const check = await validateUploadedFile(req.file, ALLOWED_IMAGE_TYPES);
    if (!check.valid) throw new ApiError(400, check.reason);
    payload.imageUrl = `/uploads/banners/${req.file.filename}`;
  }
  const banner = await Banner.create(payload);
  return sendSuccess(res, 201, 'Banner created.', { banner });
});

const updateBanner = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (req.file) {
    const check = await validateUploadedFile(req.file, ALLOWED_IMAGE_TYPES);
    if (!check.valid) throw new ApiError(400, check.reason);
    payload.imageUrl = `/uploads/banners/${req.file.filename}`;
  }
  const banner = await Banner.findByIdAndUpdate(req.params.id, payload, { new: true });
  if (!banner) throw new ApiError(404, 'Banner not found.');
  return sendSuccess(res, 200, 'Banner updated.', { banner });
});

const deleteBanner = asyncHandler(async (req, res) => {
  await Banner.findByIdAndDelete(req.params.id);
  return sendSuccess(res, 200, 'Banner deleted.');
});

// ================= TESTIMONIALS =================
const listAdminTestimonials = asyncHandler(async (_req, res) => {
  const testimonials = await Testimonial.find().sort({ sortOrder: 1, createdAt: -1 });
  return sendSuccess(res, 200, 'Testimonials retrieved.', { testimonials });
});

const createTestimonial = asyncHandler(async (req, res) => {
  const testimonial = await Testimonial.create(req.body);
  return sendSuccess(res, 201, 'Testimonial created.', { testimonial });
});

const updateTestimonial = asyncHandler(async (req, res) => {
  const testimonial = await Testimonial.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!testimonial) throw new ApiError(404, 'Testimonial not found.');
  return sendSuccess(res, 200, 'Testimonial updated.', { testimonial });
});

const deleteTestimonial = asyncHandler(async (req, res) => {
  await Testimonial.findByIdAndDelete(req.params.id);
  return sendSuccess(res, 200, 'Testimonial deleted.');
});

// ================= WEBSITE CONTENT & SETTINGS =================
const getAdminContent = asyncHandler(async (_req, res) => {
  let content = await WebsiteContent.findOne({ key: 'site_content' });
  if (!content) content = await WebsiteContent.create({ key: 'site_content' });
  return sendSuccess(res, 200, 'Website content retrieved.', { content });
});

const updateAdminContent = asyncHandler(async (req, res) => {
  const content = await WebsiteContent.findOneAndUpdate(
    { key: 'site_content' },
    { ...req.body, updatedBy: req.admin._id },
    { new: true, upsert: true }
  );
  await logAudit({ req, action: 'ADMIN_UPDATE_CONTENT', targetModel: 'WebsiteContent', targetId: content._id });
  return sendSuccess(res, 200, 'Website content updated.', { content });
});

const getAdminSettings = asyncHandler(async (_req, res) => {
  let settings = await Settings.findOne({ key: 'platform_settings' });
  if (!settings) settings = await Settings.create({ key: 'platform_settings' });
  return sendSuccess(res, 200, 'Settings retrieved.', { settings });
});

const updateAdminSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.findOneAndUpdate(
    { key: 'platform_settings' },
    { ...req.body, updatedBy: req.admin._id },
    { new: true, upsert: true }
  );
  await logAudit({ req, action: 'ADMIN_UPDATE_SETTINGS', targetModel: 'Settings', targetId: settings._id });
  return sendSuccess(res, 200, 'Platform settings saved.', { settings });
});

// ================= NOTIFICATIONS & AUDIT LOGS =================
const listAdminNotifications = asyncHandler(async (_req, res) => {
  const notifications = await Notification.find({ recipientRole: 'admin' })
    .sort({ createdAt: -1 })
    .limit(100);
  return sendSuccess(res, 200, 'Admin notifications retrieved.', { notifications });
});

const markAdminNotificationRead = asyncHandler(async (req, res) => {
  if (req.params.id === 'all') {
    await Notification.updateMany({ recipientRole: 'admin', isRead: false }, { isRead: true });
  } else {
    await Notification.findOneAndUpdate({ _id: req.params.id, recipientRole: 'admin' }, { isRead: true });
  }
  return sendSuccess(res, 200, 'Notification updated.');
});

const listAuditLogs = asyncHandler(async (req, res) => {
  const { action, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (action) filter.action = { $regex: new RegExp(escapeRegex(action), 'i') };
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    AuditLog.countDocuments(filter),
  ]);
  return sendSuccess(
    res,
    200,
    'Audit logs retrieved.',
    { logs },
    { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 }
  );
});

// ================= SPECIFICATION TEMPLATES =================
const listSpecTemplates = asyncHandler(async (_req, res) => {
  const templates = await SpecificationTemplate.find().sort({ name: 1 });
  return sendSuccess(res, 200, 'Specification templates retrieved.', { templates });
});

const createSpecTemplate = asyncHandler(async (req, res) => {
  const { name, description, applicableProjects, sections, extraSpecifications, extraNote } = req.body;
  const slug = slugify(name, { lower: true, strict: true });
  const template = await SpecificationTemplate.create({
    name,
    slug,
    description: description || '',
    applicableProjects: parseArr(applicableProjects),
    sections: Array.isArray(sections) ? sections : [],
    extraSpecifications: parseArr(extraSpecifications),
    extraNote: extraNote || undefined,
  });
  await logAudit({ req, action: 'ADMIN_CREATE_SPEC_TEMPLATE', targetModel: 'SpecificationTemplate', targetId: template._id });
  return sendSuccess(res, 201, 'Specification template created.', { template });
});

const updateSpecTemplate = asyncHandler(async (req, res) => {
  // Intentionally does NOT overwrite customized property specifications
  const template = await SpecificationTemplate.findByIdAndUpdate(
    req.params.id,
    {
      ...req.body,
      ...(req.body.name ? { slug: slugify(req.body.name, { lower: true, strict: true }) } : {}),
    },
    { new: true, runValidators: true }
  );
  if (!template) throw new ApiError(404, 'Specification template not found.');
  await logAudit({ req, action: 'ADMIN_UPDATE_SPEC_TEMPLATE', targetModel: 'SpecificationTemplate', targetId: template._id });
  return sendSuccess(res, 200, 'Specification template updated.', { template });
});

const deleteSpecTemplate = asyncHandler(async (req, res) => {
  await SpecificationTemplate.findByIdAndDelete(req.params.id);
  return sendSuccess(res, 200, 'Specification template deleted.');
});

module.exports = {
  listSpecTemplates,
  createSpecTemplate,
  updateSpecTemplate,
  deleteSpecTemplate,
  getDashboardStats,
  listUsers,
  getUserDetails,
  updateUserStatus,
  listOwnerVerifications,
  getOwnerVerificationById,
  decideOwnerVerification,
  streamOwnerDocument,
  streamPropertyDocument,
  listAdminProperties,
  getAdminPropertyById,
  createAdminProperty,
  updateAdminProperty,
  deleteAdminProperty,
  approveProperty,
  rejectProperty,
  publishProperty,
  unpublishProperty,
  listAdminEnquiries,
  updateAdminEnquiry,
  exportEnquiriesCsv,
  listAdminSiteVisits,
  updateAdminSiteVisit,
  listAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listAdminLocations,
  createLocation,
  updateLocation,
  deleteLocation,
  listAdminBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  listAdminTestimonials,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  getAdminContent,
  updateAdminContent,
  getAdminSettings,
  updateAdminSettings,
  listAdminNotifications,
  markAdminNotificationRead,
  listAuditLogs,
};
