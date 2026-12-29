const { body } = require('express-validator');

const passwordRule = body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters long.')
  .matches(/[A-Z]/)
  .withMessage('Password must contain at least one uppercase letter.')
  .matches(/[a-z]/)
  .withMessage('Password must contain at least one lowercase letter.')
  .matches(/[0-9]/)
  .withMessage('Password must contain at least one number.')
  .matches(/[^A-Za-z0-9]/)
  .withMessage('Password must contain at least one special character.');

const registerCustomerValidator = [
  body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name is required.'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email address is required.'),
  body('mobile')
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Enter a valid 10-digit Indian mobile number.'),
  passwordRule,
  body('acceptTerms')
    .custom((v) => v === true || v === 'true')
    .withMessage('You must accept the Terms and Conditions.'),
];

const registerOwnerValidator = [
  ...registerCustomerValidator,
  body('street').trim().notEmpty().withMessage('Complete address is required.'),
  body('city').trim().notEmpty().withMessage('City is required.'),
  body('state').trim().notEmpty().withMessage('State is required.'),
  body('pinCode')
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Enter a valid 6-digit PIN code.'),
  body('ownerType')
    .isIn(['Individual', 'Builder', 'Agent'])
    .withMessage('Select a valid owner type.'),
  body('identityDocumentType')
    .isIn([
      'PAN Card',
      'Passport',
      'Voter ID',
      'Driving Licence',
      'Masked Aadhaar (Optional)',
    ])
    .withMessage('Select a valid identity document type.'),
  body('verificationConsent')
    .custom((v) => v === true || v === 'true')
    .withMessage('Consent for document verification is mandatory.'),
];

const loginValidator = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

const enquiryValidator = [
  body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name is required.'),
  body('email')
    .optional({ values: 'falsy' })
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required.'),
  body('mobile')
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Enter a valid 10-digit Indian mobile number.'),
  body('interestedPropertyType').optional().trim().isLength({ max: 180 }),
  body('message').optional().trim().isLength({ max: 2000 }),
  body('preferredContactMethod')
    .optional()
    .isIn(['Phone Call', 'Email', 'WhatsApp'])
    .withMessage('Invalid preferred contact method.'),
];

const siteVisitValidator = [
  body('propertyId').notEmpty().withMessage('Property is required.'),
  body('preferredDate').isISO8601().withMessage('Valid preferred date is required.'),
  body('preferredTime').trim().notEmpty().withMessage('Preferred time slot is required.'),
  body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name is required.'),
  body('email')
    .optional({ values: 'falsy' })
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required.'),
  body('mobile')
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Enter a valid 10-digit Indian mobile number.'),
];

module.exports = {
  registerCustomerValidator,
  registerOwnerValidator,
  loginValidator,
  enquiryValidator,
  siteVisitValidator,
  passwordRule,
};
