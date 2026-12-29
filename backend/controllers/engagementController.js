const Enquiry = require('../models/Enquiry');
const SiteVisit = require('../models/SiteVisit');
const Favourite = require('../models/Favourite');
const Property = require('../models/Property');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { notifyAdmins, notifyUser } = require('../services/notificationService');

const createEnquiry = asyncHandler(async (req, res) => {
  const {
    propertyId,
    type = 'Enquiry',
    fullName,
    email = '',
    mobile,
    interestedPropertyType = '',
    message = '',
    preferredContactMethod = 'Phone Call',
  } = req.body;

  let property = null;
  if (propertyId) {
    property = await Property.findOne({
      _id: propertyId,
      approvalStatus: 'Approved',
      publicationStatus: 'Published',
    });
    if (!property) {
      throw new ApiError(404, 'Selected property was not found or is unavailable.');
    }
  }

  // Prevent duplicate submission within 2 minutes (match by mobile)
  const recentDuplicate = await Enquiry.findOne({
    mobile: String(mobile).trim(),
    property: property ? property._id : null,
    type,
    createdAt: { $gte: new Date(Date.now() - 2 * 60 * 1000) },
  });
  if (recentDuplicate) {
    throw new ApiError(429, 'You have already submitted a similar enquiry moments ago.');
  }

  const enquiry = await Enquiry.create({
    property: property ? property._id : null,
    user: req.user?._id || null,
    type,
    fullName,
    email: email ? String(email).toLowerCase() : '',
    mobile: String(mobile).trim(),
    interestedPropertyType: String(interestedPropertyType || '').trim(),
    message,
    preferredContactMethod,
    status: 'New',
  });

  if (req.user) {
    await notifyUser({
      recipient: req.user._id,
      recipientEmail: req.user.email,
      title: 'Enquiry Received',
      message: property
        ? `We have received your enquiry for "${property.title}". Our advisory team will reach out shortly.`
        : 'We have received your enquiry. Our advisory team will reach out shortly.',
      type: 'enquiry',
      link: '/my-enquiries',
      sendMail: true,
    });
  }

  await notifyAdmins({
    title: `New ${type} Received`,
    message: `${fullName} (${mobile}) submitted a ${type.toLowerCase()}${property ? ` for "${property.title}"` : ''}.`,
    type: 'enquiry',
    link: '/admin/enquiries',
  });

  return sendSuccess(res, 201, 'Your enquiry has been submitted successfully.', { enquiry });
});

const getMyEnquiries = asyncHandler(async (req, res) => {
  const enquiries = await Enquiry.find({
    $or: [{ user: req.user._id }, { email: req.user.email }],
  })
    .populate('property', 'title slug price listingPurpose location images availabilityStatus')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, 'Your enquiries retrieved.', { enquiries });
});

const createSiteVisit = asyncHandler(async (req, res) => {
  const { propertyId, preferredDate, preferredTime, fullName, email = '', mobile, message = '' } =
    req.body;

  const property = await Property.findOne({
    _id: propertyId,
    approvalStatus: 'Approved',
    publicationStatus: 'Published',
  });
  if (!property) {
    throw new ApiError(404, 'Selected property is not available for site visits.');
  }

  const visitDate = new Date(preferredDate);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  if (Number.isNaN(visitDate.getTime()) || visitDate < todayStart) {
    throw new ApiError(400, 'Please select a valid future date for the site visit.');
  }

  const duplicate = await SiteVisit.findOne({
    property: property._id,
    mobile: String(mobile).trim(),
    preferredDate: visitDate,
    preferredTime,
    status: { $in: ['Pending', 'Confirmed', 'Rescheduled'] },
  });
  if (duplicate) {
    throw new ApiError(409, 'A site visit request for this date and time already exists.');
  }

  const siteVisit = await SiteVisit.create({
    property: property._id,
    user: req.user?._id || null,
    fullName,
    email: email ? String(email).toLowerCase() : '',
    mobile: String(mobile).trim(),
    preferredDate: visitDate,
    preferredTime,
    message,
    status: 'Pending',
  });

  if (req.user) {
    await notifyUser({
      recipient: req.user._id,
      recipientEmail: req.user.email,
      title: 'Site Visit Requested',
      message: `Your site visit request for "${property.title}" on ${visitDate.toDateString()} (${preferredTime}) is pending confirmation.`,
      type: 'site_visit',
      link: '/my-site-visits',
      sendMail: true,
    });
  }

  await notifyAdmins({
    title: 'New Site Visit Request',
    message: `${fullName} requested a visit for "${property.title}" on ${visitDate.toDateString()} at ${preferredTime}.`,
    type: 'site_visit',
    link: '/admin/site-visits',
  });

  return sendSuccess(res, 201, 'Site visit request submitted successfully.', { siteVisit });
});

const getMySiteVisits = asyncHandler(async (req, res) => {
  const siteVisits = await SiteVisit.find({
    $or: [{ user: req.user._id }, { email: req.user.email }],
  })
    .populate('property', 'title slug price listingPurpose location images')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, 'Your site visits retrieved.', { siteVisits });
});

const getFavourites = asyncHandler(async (req, res) => {
  const favourites = await Favourite.find({ user: req.user._id })
    .populate({
      path: 'property',
      match: { approvalStatus: 'Approved', publicationStatus: 'Published' },
      select: '-privateDocuments -verificationHistory',
      populate: { path: 'category', select: 'name slug hasBedrooms' },
    })
    .sort({ createdAt: -1 });

  const properties = favourites.filter((f) => f.property).map((f) => f.property);
  const favouriteIds = properties.map((p) => String(p._id));

  return sendSuccess(res, 200, 'Saved properties retrieved.', { properties, favouriteIds });
});

const addFavourite = asyncHandler(async (req, res) => {
  const property = await Property.findOne({
    _id: req.params.propertyId,
    approvalStatus: 'Approved',
    publicationStatus: 'Published',
  });
  if (!property) {
    throw new ApiError(404, 'Property not found.');
  }

  await Favourite.findOneAndUpdate(
    { user: req.user._id, property: property._id },
    { user: req.user._id, property: property._id },
    { upsert: true, new: true }
  );

  return sendSuccess(res, 201, 'Property saved to your favourites.');
});

const removeFavourite = asyncHandler(async (req, res) => {
  await Favourite.findOneAndDelete({
    user: req.user._id,
    property: req.params.propertyId,
  });
  return sendSuccess(res, 200, 'Property removed from your favourites.');
});

module.exports = {
  createEnquiry,
  getMyEnquiries,
  createSiteVisit,
  getMySiteVisits,
  getFavourites,
  addFavourite,
  removeFavourite,
};
