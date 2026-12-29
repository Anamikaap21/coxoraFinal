const express = require('express');
const router = express.Router();
const propertyController = require('../controllers/propertyController');
const { authenticatePublic, requireVerifiedOwner } = require('../middleware/auth');
const { propertyMixedUpload } = require('../middleware/upload');

// Static public routes BEFORE dynamic /:slug
router.get('/', propertyController.listPublicProperties);
router.get('/featured', propertyController.getFeaturedProperties);
router.get('/search', propertyController.searchSuggestions);

// Protected owner routes BEFORE /:slug
router.get('/my-listings', authenticatePublic, propertyController.getMyListings);
router.get('/my-listings/:id', authenticatePublic, propertyController.getMyListingById);

router.post(
  '/',
  authenticatePublic,
  requireVerifiedOwner,
  propertyMixedUpload.fields([
    { name: 'images', maxCount: 12 },
    { name: 'ownershipDocuments', maxCount: 5 },
  ]),
  propertyController.createOwnerProperty
);

router.patch(
  '/:id',
  authenticatePublic,
  requireVerifiedOwner,
  propertyMixedUpload.fields([
    { name: 'images', maxCount: 12 },
    { name: 'ownershipDocuments', maxCount: 5 },
  ]),
  propertyController.updateOwnerProperty
);

router.post('/:id/resubmit', authenticatePublic, requireVerifiedOwner, propertyController.resubmitProperty);
router.delete('/:id', authenticatePublic, propertyController.deleteOwnerProperty);

// Public dynamic slug route last
router.get('/:slug', propertyController.getPropertyBySlug);

module.exports = router;
