const express = require('express');
const router = express.Router();
const contentController = require('../controllers/contentController');

router.get('/categories', contentController.getPublicCategories);
router.get('/locations', contentController.getPublicLocations);
router.get('/banners', contentController.getPublicBanners);
router.get('/testimonials', contentController.getPublicTestimonials);
router.get('/website-content', contentController.getPublicContent);

module.exports = router;
