const fs = require('fs');
const User = require('../models/User');
const OwnerVerification = require('../models/OwnerVerification');
const Notification = require('../models/Notification');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const {
  ALLOWED_DOCUMENT_TYPES,
  validateUploadedFile,
  safeDeleteFile,
  resolvePrivateDocumentPath,
} = require('../utils/fileSecurity');
const { notifyAdmins, notifyUser } = require('../services/notificationService');

const cleanupFiles = (filesObj = {}) => {
  Object.values(filesObj).forEach((arr) => {
    if (Array.isArray(arr)) arr.forEach((f) => safeDeleteFile(f.path));
  });
};

const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Profile fetched.', { user: req.user.toSafeJSON() });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, mobile, address } = req.body;
  const user = await User.findById(req.user._id);

  if (fullName) user.fullName = String(fullName).trim();
  if (mobile) {
    if (!/^[6-9]\d{9}$/.test(String(mobile).trim())) {
      throw new ApiError(400, 'Enter a valid 10-digit Indian mobile number.');
    }
    user.mobile = String(mobile).trim();
  }
  if (address && typeof address === 'object') {
    user.address = {
      street: String(address.street ?? user.address?.street ?? '').trim(),
      city: String(address.city ?? user.address?.city ?? '').trim(),
      state: String(address.state ?? user.address?.state ?? '').trim(),
      pinCode: String(address.pinCode ?? user.address?.pinCode ?? '').trim(),
    };
  }

  await user.save();
  return sendSuccess(res, 200, 'Profile updated successfully.', { user: user.toSafeJSON() });
});

const getVerificationStatus = asyncHandler(async (req, res) => {
  const verification = await OwnerVerification.findOne({ user: req.user._id }).select(
    '-documents.storedName'
  );
  return sendSuccess(res, 200, 'Verification status retrieved.', {
    role: req.user.role,
    verificationStatus: req.user.verificationStatus,
    verification: verification || null,
  });
});

const applyAsOwner = asyncHandler(async (req, res) => {
  const files = req.files || {};
  try {
    if (req.user.role === 'admin') {
      cleanupFiles(files);
      throw new ApiError(400, 'Administrators do not need owner verification.');
    }

    const { ownerType, identityDocumentType, street, city, state, pinCode, verificationConsent } =
      req.body;

    if (!ownerType || !identityDocumentType || !street || !city || !state || !pinCode) {
      cleanupFiles(files);
      throw new ApiError(400, 'All owner verification fields are required.');
    }

    if (verificationConsent !== true && verificationConsent !== 'true') {
      cleanupFiles(files);
      throw new ApiError(400, 'Consent for document verification is mandatory.');
    }

    const identityFile = files.identityDocument?.[0];
    const addressFile = files.addressProof?.[0];
    const businessFile = files.businessDocument?.[0];
    const supportingFiles = files.supportingDocuments || [];

    if (!identityFile || !addressFile) {
      cleanupFiles(files);
      throw new ApiError(400, 'Identity Document and Address Proof are mandatory.');
    }

    if ((ownerType === 'Builder' || ownerType === 'Agent') && !businessFile) {
      cleanupFiles(files);
      throw new ApiError(400, 'Business or Agent registration document is required.');
    }

    const allFiles = [identityFile, addressFile, ...(businessFile ? [businessFile] : []), ...supportingFiles];
    for (const file of allFiles) {
      const check = await validateUploadedFile(file, ALLOWED_DOCUMENT_TYPES);
      if (!check.valid) {
        cleanupFiles(files);
        throw new ApiError(400, check.reason);
      }
    }

    const documents = [
      {
        docCategory: 'identity',
        documentType: identityDocumentType,
        originalName: identityFile.originalname,
        storedName: identityFile.filename,
        mimeType: identityFile.mimetype,
        sizeBytes: identityFile.size,
      },
      {
        docCategory: 'address',
        documentType: 'Address Proof',
        originalName: addressFile.originalname,
        storedName: addressFile.filename,
        mimeType: addressFile.mimetype,
        sizeBytes: addressFile.size,
      },
    ];
    if (businessFile) {
      documents.push({
        docCategory: 'business',
        documentType: ownerType === 'Builder' ? 'Business Registration' : 'Agent Registration',
        originalName: businessFile.originalname,
        storedName: businessFile.filename,
        mimeType: businessFile.mimetype,
        sizeBytes: businessFile.size,
      });
    }
    supportingFiles.forEach((f) => {
      documents.push({
        docCategory: 'supporting',
        documentType: 'Supporting Document',
        originalName: f.originalname,
        storedName: f.filename,
        mimeType: f.mimetype,
        sizeBytes: f.size,
      });
    });

    const user = await User.findById(req.user._id);
    user.role = 'owner';
    user.ownerType = ownerType;
    user.address = { street, city, state, pinCode };
    user.verificationStatus = 'Pending';
    await user.save();

    let verification = await OwnerVerification.findOne({ user: user._id });
    if (verification) {
      verification.ownerType = ownerType;
      verification.identityDocumentType = identityDocumentType;
      verification.address = { street, city, state, pinCode };
      verification.documents = documents;
      verification.verificationConsent = true;
      verification.status = 'Pending';
      verification.rejectionReason = '';
      verification.history.push({
        action: 'Resubmitted',
        reason: 'Owner verification application submitted.',
        timestamp: new Date(),
      });
      await verification.save();
    } else {
      verification = await OwnerVerification.create({
        user: user._id,
        ownerType,
        identityDocumentType,
        address: { street, city, state, pinCode },
        documents,
        verificationConsent: true,
        status: 'Pending',
        history: [
          {
            action: 'Submitted',
            reason: 'Customer applied to become a verified property owner.',
            timestamp: new Date(),
          },
        ],
      });
    }

    await notifyUser({
      recipient: user._id,
      recipientEmail: user.email,
      title: 'Owner Verification Submitted',
      message: 'Your owner verification documents have been received and are pending admin review.',
      type: 'owner_verification',
      link: '/verification-status',
      sendMail: true,
    });

    await notifyAdmins({
      title: 'New Owner Verification Application',
      message: `${user.fullName} applied to become a verified ${ownerType}.`,
      type: 'owner_verification',
      link: '/admin/owner-verifications',
    });

    return sendSuccess(res, 200, 'Owner verification application submitted successfully.', {
      user: user.toSafeJSON(),
      verificationStatus: user.verificationStatus,
    });
  } catch (err) {
    cleanupFiles(files);
    throw err;
  }
});

const resubmitDocuments = asyncHandler(async (req, res) => {
  const files = req.files || {};
  try {
    const verification = await OwnerVerification.findOne({ user: req.user._id });
    if (!verification) {
      cleanupFiles(files);
      throw new ApiError(404, 'No owner verification record found. Please apply first.');
    }

    const uploadedList = [
      ...(files.identityDocument || []),
      ...(files.addressProof || []),
      ...(files.businessDocument || []),
      ...(files.supportingDocuments || []),
    ];

    if (uploadedList.length === 0) {
      cleanupFiles(files);
      throw new ApiError(400, 'Please upload at least one updated document.');
    }

    for (const file of uploadedList) {
      const check = await validateUploadedFile(file, ALLOWED_DOCUMENT_TYPES);
      if (!check.valid) {
        cleanupFiles(files);
        throw new ApiError(400, check.reason);
      }
    }

    const replaceCategory = (category, docType, file) => {
      verification.documents = verification.documents.filter((d) => d.docCategory !== category);
      verification.documents.push({
        docCategory: category,
        documentType: docType,
        originalName: file.originalname,
        storedName: file.filename,
        mimeType: file.mimetype,
        sizeBytes: file.size,
      });
    };

    if (files.identityDocument?.[0]) {
      replaceCategory(
        'identity',
        req.body.identityDocumentType || verification.identityDocumentType,
        files.identityDocument[0]
      );
      if (req.body.identityDocumentType) {
        verification.identityDocumentType = req.body.identityDocumentType;
      }
    }
    if (files.addressProof?.[0]) {
      replaceCategory('address', 'Address Proof', files.addressProof[0]);
    }
    if (files.businessDocument?.[0]) {
      replaceCategory('business', 'Business/Agent Registration', files.businessDocument[0]);
    }
    if (files.supportingDocuments?.length) {
      files.supportingDocuments.forEach((f) => {
        verification.documents.push({
          docCategory: 'supporting',
          documentType: 'Supporting Document',
          originalName: f.originalname,
          storedName: f.filename,
          mimeType: f.mimetype,
          sizeBytes: f.size,
        });
      });
    }

    if (req.body.street || req.body.city || req.body.state || req.body.pinCode) {
      verification.address = {
        street: req.body.street || verification.address.street,
        city: req.body.city || verification.address.city,
        state: req.body.state || verification.address.state,
        pinCode: req.body.pinCode || verification.address.pinCode,
      };
    }

    verification.status = 'Pending';
    verification.rejectionReason = '';
    verification.history.push({
      action: 'Resubmitted',
      reason: req.body.note || 'Updated documents resubmitted by owner.',
      timestamp: new Date(),
    });
    await verification.save();

    await User.findByIdAndUpdate(req.user._id, { verificationStatus: 'Pending' });

    await notifyAdmins({
      title: 'Owner Documents Resubmitted',
      message: `${req.user.fullName} resubmitted verification documents for review.`,
      type: 'owner_verification',
      link: '/admin/owner-verifications',
    });

    return sendSuccess(res, 200, 'Documents resubmitted successfully for admin review.');
  } catch (err) {
    cleanupFiles(files);
    throw err;
  }
});

const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({
    recipient: req.user._id,
    recipientRole: 'user',
  })
    .sort({ createdAt: -1 })
    .limit(50);

  return sendSuccess(res, 200, 'Notifications retrieved.', { notifications });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { isRead: true }
  );
  return sendSuccess(res, 200, 'Notification marked as read.');
});

const downloadOwnDocument = asyncHandler(async (req, res) => {
  const verification = await OwnerVerification.findOne({ user: req.user._id });
  if (!verification) throw new ApiError(404, 'Verification record not found.');

  const doc = verification.documents.id(req.params.docId);
  if (!doc) throw new ApiError(404, 'Document not found.');

  const fullPath = resolvePrivateDocumentPath(doc.storedName);
  if (!fullPath || !fs.existsSync(fullPath)) {
    throw new ApiError(404, 'Document file is unavailable.');
  }

  res.setHeader('Content-Type', doc.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName)}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.sendFile(fullPath);
});

module.exports = {
  getProfile,
  updateProfile,
  getVerificationStatus,
  applyAsOwner,
  resubmitDocuments,
  getMyNotifications,
  markNotificationRead,
  downloadOwnDocument,
};
