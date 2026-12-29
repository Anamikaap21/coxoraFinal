const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticatePublic, authenticateAdmin } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');
const { documentUpload } = require('../middleware/upload');
const validate = require('../middleware/validate');
const {
  registerCustomerValidator,
  registerOwnerValidator,
  loginValidator,
} = require('../validators/validators');

// Public auth routes
router.post('/register', authLimiter, registerCustomerValidator, validate, authController.registerCustomer);
router.post(
  '/register-owner',
  authLimiter,
  documentUpload.fields([
    { name: 'identityDocument', maxCount: 1 },
    { name: 'addressProof', maxCount: 1 },
    { name: 'businessDocument', maxCount: 1 },
    { name: 'supportingDocuments', maxCount: 5 },
  ]),
  registerOwnerValidator,
  validate,
  authController.registerOwner
);
router.post('/login', authLimiter, loginValidator, validate, authController.loginPublic);
router.post('/logout', authController.logoutPublic);
router.post('/refresh', authController.refreshPublic);
router.post('/forgot-password', authLimiter, authController.forgotPassword);
router.post('/reset-password', authLimiter, authController.resetPassword);
router.post('/verify-email', authController.verifyEmail);
router.get('/me', authenticatePublic, authController.getMePublic);

// Dedicated Admin auth routes (strictly isolated scope & secrets)
router.post('/admin/login', authLimiter, loginValidator, validate, authController.loginAdmin);
router.post('/admin/logout', authController.logoutAdmin);
router.post('/admin/refresh', authController.refreshAdmin);
router.get('/admin/me', authenticateAdmin, authController.getMeAdmin);

module.exports = router;
