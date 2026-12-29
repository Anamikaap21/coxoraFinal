const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'platform_settings',
      unique: true,
    },
    siteName: {
      type: String,
      default: 'Coxora Estate',
    },
    allowOwnerRegistration: {
      type: Boolean,
      default: true,
    },
    requireReapprovalOnEdit: {
      type: Boolean,
      default: true,
    },
    adminInactivityMinutes: {
      type: Number,
      default: 30,
      min: 5,
      max: 240,
    },
    maxDocumentSizeMB: {
      type: Number,
      default: 10,
    },
    maxPropertyImageSizeMB: {
      type: Number,
      default: 5,
    },
    documentRetentionDays: {
      type: Number,
      default: 365,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    reraNotice: {
      type: String,
      default: 'Verify project RERA registration details on the respective state RERA portal before committing.',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
