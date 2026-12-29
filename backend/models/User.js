const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    userCode: {
      type: String,
      unique: true,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['customer', 'owner', 'admin'],
      default: 'customer',
      index: true,
    },
    ownerType: {
      type: String,
      enum: ['Individual', 'Builder', 'Agent', ''],
      default: '',
    },
    address: {
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      pinCode: { type: String, trim: true, default: '' },
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: [
        'Not Applicable',
        'Pending',
        'Under Review',
        'Approved',
        'Rejected',
        'Resubmission Required',
        'Suspended',
      ],
      default: 'Not Applicable',
      index: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
      default: null,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    suspendedReason: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

userSchema.pre('save', function generateUserCode(next) {
  if (!this.userCode) {
    const suffix = Math.floor(100000 + Math.random() * 900000);
    this.userCode = `CXU-${suffix}`;
  }
  next();
});

userSchema.methods.comparePassword = async function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    userCode: this.userCode,
    fullName: this.fullName,
    email: this.email,
    mobile: this.mobile,
    role: this.role,
    ownerType: this.ownerType,
    address: this.address,
    accountStatus: this.accountStatus,
    verificationStatus: this.verificationStatus,
    emailVerified: this.emailVerified,
    lastLoginAt: this.lastLoginAt,
    suspendedReason: this.suspendedReason,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('User', userSchema);
