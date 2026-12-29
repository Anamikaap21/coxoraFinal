const mongoose = require('mongoose');

const documentSubSchema = new mongoose.Schema(
  {
    docCategory: {
      type: String,
      enum: ['identity', 'address', 'business', 'supporting'],
      required: true,
    },
    documentType: {
      type: String,
      required: true,
      trim: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    storedName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const historySubSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['Submitted', 'Resubmitted', 'Under Review', 'Approved', 'Rejected', 'Resubmission Required', 'Suspended', 'Reactivated'],
      required: true,
    },
    reason: {
      type: String,
      default: '',
      trim: true,
    },
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const ownerVerificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    ownerType: {
      type: String,
      enum: ['Individual', 'Builder', 'Agent'],
      required: true,
    },
    identityDocumentType: {
      type: String,
      enum: [
        'PAN Card',
        'Passport',
        'Voter ID',
        'Driving Licence',
        'Masked Aadhaar (Optional)',
      ],
      required: true,
    },
    address: {
      street: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      pinCode: { type: String, required: true, trim: true },
    },
    documents: {
      type: [documentSubSchema],
      default: [],
    },
    verificationConsent: {
      type: Boolean,
      required: true,
      validate: {
        validator: (v) => v === true,
        message: 'Consent for document verification is required',
      },
    },
    status: {
      type: String,
      enum: [
        'Pending',
        'Under Review',
        'Approved',
        'Rejected',
        'Resubmission Required',
        'Suspended',
      ],
      default: 'Pending',
      index: true,
    },
    adminNote: {
      type: String,
      default: '',
      trim: true,
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    history: {
      type: [historySubSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('OwnerVerification', ownerVerificationSchema);
