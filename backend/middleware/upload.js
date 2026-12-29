const multer = require('multer');
const path = require('path');
const env = require('../config/env');
const ApiError = require('../utils/apiError');
const {
  PRIVATE_DOCS_DIR,
  PROPERTY_IMAGES_DIR,
  BANNERS_DIR,
  ALLOWED_DOCUMENT_TYPES,
  ALLOWED_IMAGE_TYPES,
  generateSafeFilename,
  ensureUploadDirs,
} = require('../utils/fileSecurity');

ensureUploadDirs();

const makeStorage = (destDir) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, destDir),
    filename: (_req, file, cb) => cb(null, generateSafeFilename(file.originalname)),
  });

const makeFileFilter = (allowedMap, label) => (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const allowedMimes = allowedMap[ext];
  if (!allowedMimes || !allowedMimes.includes(file.mimetype)) {
    return cb(new ApiError(400, `Invalid ${label} format. Allowed: ${Object.keys(allowedMap).join(', ')}`));
  }
  return cb(null, true);
};

const documentUpload = multer({
  storage: makeStorage(PRIVATE_DOCS_DIR),
  limits: { fileSize: env.MAX_DOCUMENT_SIZE_MB * 1024 * 1024 },
  fileFilter: makeFileFilter(ALLOWED_DOCUMENT_TYPES, 'document'),
});

const propertyMixedUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, file, cb) => {
      if (file.fieldname === 'ownershipDocuments') {
        cb(null, PRIVATE_DOCS_DIR);
      } else {
        cb(null, PROPERTY_IMAGES_DIR);
      }
    },
    filename: (_req, file, cb) => cb(null, generateSafeFilename(file.originalname)),
  }),
  limits: {
    fileSize: Math.max(env.MAX_DOCUMENT_SIZE_MB, env.MAX_PROPERTY_IMAGE_SIZE_MB) * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.fieldname === 'ownershipDocuments') {
      const mimes = ALLOWED_DOCUMENT_TYPES[ext];
      if (!mimes || !mimes.includes(file.mimetype)) {
        return cb(new ApiError(400, 'Ownership documents must be PDF, JPG, JPEG, or PNG.'));
      }
      return cb(null, true);
    }
    const mimes = ALLOWED_IMAGE_TYPES[ext];
    if (!mimes || !mimes.includes(file.mimetype)) {
      return cb(new ApiError(400, 'Property images must be JPG, JPEG, PNG, or WEBP.'));
    }
    return cb(null, true);
  },
});

const bannerImageUpload = multer({
  storage: makeStorage(BANNERS_DIR),
  limits: { fileSize: env.MAX_PROPERTY_IMAGE_SIZE_MB * 1024 * 1024 },
  fileFilter: makeFileFilter(ALLOWED_IMAGE_TYPES, 'image'),
});

module.exports = {
  documentUpload,
  propertyMixedUpload,
  bannerImageUpload,
};
