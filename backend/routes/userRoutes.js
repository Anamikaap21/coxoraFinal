const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticatePublic } = require('../middleware/auth');
const { documentUpload } = require('../middleware/upload');

router.use(authenticatePublic);

router.get('/profile', userController.getProfile);
router.patch('/profile', userController.updateProfile);
router.get('/verification-status', userController.getVerificationStatus);
router.get('/notifications', userController.getMyNotifications);
router.patch('/notifications/:id/read', userController.markNotificationRead);
router.get('/documents/:docId', userController.downloadOwnDocument);

router.post(
  '/apply-owner',
  documentUpload.fields([
    { name: 'identityDocument', maxCount: 1 },
    { name: 'addressProof', maxCount: 1 },
    { name: 'businessDocument', maxCount: 1 },
    { name: 'supportingDocuments', maxCount: 5 },
  ]),
  userController.applyAsOwner
);

router.post(
  '/resubmit-documents',
  documentUpload.fields([
    { name: 'identityDocument', maxCount: 1 },
    { name: 'addressProof', maxCount: 1 },
    { name: 'businessDocument', maxCount: 1 },
    { name: 'supportingDocuments', maxCount: 5 },
  ]),
  userController.resubmitDocuments
);

module.exports = router;
