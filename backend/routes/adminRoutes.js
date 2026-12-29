const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateAdmin } = require('../middleware/auth');
const { propertyMixedUpload, bannerImageUpload } = require('../middleware/upload');

// Every single admin route strictly requires verified admin session
router.use(authenticateAdmin);

// Dashboard
router.get('/dashboard', adminController.getDashboardStats);

// Users
router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUserDetails);
router.patch('/users/:id/status', adminController.updateUserStatus);

// Owner Verifications & Private Docs
router.get('/owner-verifications', adminController.listOwnerVerifications);
router.get('/owner-verifications/:id', adminController.getOwnerVerificationById);
router.patch('/owner-verifications/:id/approve', adminController.decideOwnerVerification('Approved'));
router.patch('/owner-verifications/:id/reject', adminController.decideOwnerVerification('Rejected'));
router.patch('/owner-verifications/:id/resubmit', adminController.decideOwnerVerification('Resubmission Required'));
router.patch('/owner-verifications/:id/under-review', adminController.decideOwnerVerification('Under Review'));
router.get('/owner-verifications/:id/documents/:docId', adminController.streamOwnerDocument);

// Properties
router.get('/properties', adminController.listAdminProperties);
router.get('/properties/:id', adminController.getAdminPropertyById);
router.get('/properties/:id/documents/:docId', adminController.streamPropertyDocument);
router.post(
  '/properties',
  propertyMixedUpload.fields([{ name: 'images', maxCount: 15 }]),
  adminController.createAdminProperty
);
router.patch(
  '/properties/:id',
  propertyMixedUpload.fields([{ name: 'images', maxCount: 15 }]),
  adminController.updateAdminProperty
);
router.delete('/properties/:id', adminController.deleteAdminProperty);
router.patch('/properties/:id/approve', adminController.approveProperty);
router.patch('/properties/:id/reject', adminController.rejectProperty);
router.patch('/properties/:id/publish', adminController.publishProperty);
router.patch('/properties/:id/unpublish', adminController.unpublishProperty);

// Enquiries & CSV export (static before :id)
router.get('/enquiries/export/csv', adminController.exportEnquiriesCsv);
router.get('/enquiries', adminController.listAdminEnquiries);
router.patch('/enquiries/:id', adminController.updateAdminEnquiry);

// Site Visits
router.get('/site-visits', adminController.listAdminSiteVisits);
router.patch('/site-visits/:id', adminController.updateAdminSiteVisit);

// Categories
router.get('/categories', adminController.listAdminCategories);
router.post('/categories', adminController.createCategory);
router.patch('/categories/:id', adminController.updateCategory);
router.delete('/categories/:id', adminController.deleteCategory);

// Specification Templates
router.get('/specification-templates', adminController.listSpecTemplates);
router.post('/specification-templates', adminController.createSpecTemplate);
router.patch('/specification-templates/:id', adminController.updateSpecTemplate);
router.delete('/specification-templates/:id', adminController.deleteSpecTemplate);

// Locations
router.get('/locations', adminController.listAdminLocations);
router.post('/locations', adminController.createLocation);
router.patch('/locations/:id', adminController.updateLocation);
router.delete('/locations/:id', adminController.deleteLocation);

// Banners
router.get('/banners', adminController.listAdminBanners);
router.post('/banners', bannerImageUpload.single('image'), adminController.createBanner);
router.patch('/banners/:id', bannerImageUpload.single('image'), adminController.updateBanner);
router.delete('/banners/:id', adminController.deleteBanner);

// Testimonials
router.get('/testimonials', adminController.listAdminTestimonials);
router.post('/testimonials', adminController.createTestimonial);
router.patch('/testimonials/:id', adminController.updateTestimonial);
router.delete('/testimonials/:id', adminController.deleteTestimonial);

// Website Content & Settings
router.get('/content', adminController.getAdminContent);
router.patch('/content', adminController.updateAdminContent);
router.get('/settings', adminController.getAdminSettings);
router.patch('/settings', adminController.updateAdminSettings);

// Notifications & Audit Logs
router.get('/notifications', adminController.listAdminNotifications);
router.patch('/notifications/:id/read', adminController.markAdminNotificationRead);
router.get('/audit-logs', adminController.listAuditLogs);

module.exports = router;
