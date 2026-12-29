const mongoose = require('mongoose');

const enquirySchema = new mongoose.Schema(
  {
    enquiryCode: {
      type: String,
      unique: true,
      index: true,
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      default: null,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: ['Enquiry', 'Callback', 'General Contact'],
      default: 'Enquiry',
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
    },
    interestedPropertyType: {
      type: String,
      default: '',
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
    },
    message: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000,
    },
    preferredContactMethod: {
      type: String,
      enum: ['Phone Call', 'Email', 'WhatsApp'],
      default: 'Phone Call',
    },
    status: {
      type: String,
      enum: [
        'New',
        'Contacted',
        'Interested',
        'Site Visit Scheduled',
        'Negotiation',
        'Converted',
        'Closed',
        'Cancelled',
      ],
      default: 'New',
      index: true,
    },
    internalNotes: {
      type: String,
      default: '',
      trim: true,
    },
    handledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

enquirySchema.pre('save', function generateCode(next) {
  if (!this.enquiryCode) {
    const suffix = Math.floor(100000 + Math.random() * 900000);
    this.enquiryCode = `CXE-${suffix}`;
  }
  next();
});

module.exports = mongoose.model('Enquiry', enquirySchema);
