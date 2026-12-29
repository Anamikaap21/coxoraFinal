const PropertyCategory = require('../models/PropertyCategory');
const Location = require('../models/Location');
const Banner = require('../models/Banner');
const Testimonial = require('../models/Testimonial');
const WebsiteContent = require('../models/WebsiteContent');
const Property = require('../models/Property');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const getPublicCategories = asyncHandler(async (_req, res) => {
  const categories = await PropertyCategory.find({ isActive: true }).sort({
    sortOrder: 1,
    name: 1,
  });

  const counts = await Property.aggregate([
    { $match: { approvalStatus: 'Approved', publicationStatus: 'Published' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));

  const data = categories.map((cat) => ({
    ...cat.toObject(),
    propertyCount: countMap[String(cat._id)] || 0,
  }));

  return sendSuccess(res, 200, 'Categories retrieved.', { categories: data });
});

const getPublicLocations = asyncHandler(async (_req, res) => {
  const locations = await Location.find({ isActive: true }).sort({ isFeatured: -1, city: 1 });

  const counts = await Property.aggregate([
    { $match: { approvalStatus: 'Approved', publicationStatus: 'Published' } },
    { $group: { _id: { $toLower: '$location.city' }, count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [c._id, c.count]));

  const data = locations.map((loc) => ({
    ...loc.toObject(),
    propertyCount: countMap[loc.city.toLowerCase()] || 0,
  }));

  return sendSuccess(res, 200, 'Locations retrieved.', { locations: data });
});

const getPublicBanners = asyncHandler(async (_req, res) => {
  const banners = await Banner.find({ isActive: true }).sort({ sortOrder: 1, createdAt: -1 });
  return sendSuccess(res, 200, 'Banners retrieved.', { banners });
});

const getPublicTestimonials = asyncHandler(async (_req, res) => {
  const testimonials = await Testimonial.find({ isActive: true }).sort({
    sortOrder: 1,
    createdAt: -1,
  });
  return sendSuccess(res, 200, 'Testimonials retrieved.', { testimonials });
});

const getPublicContent = asyncHandler(async (_req, res) => {
  let content = await WebsiteContent.findOne({ key: 'site_content' });
  if (!content) {
    content = await WebsiteContent.create({ key: 'site_content' });
  }
  return sendSuccess(res, 200, 'Website content retrieved.', { content });
});

module.exports = {
  getPublicCategories,
  getPublicLocations,
  getPublicBanners,
  getPublicTestimonials,
  getPublicContent,
};
