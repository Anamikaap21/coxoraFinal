const mongoose = require('mongoose');

const propertyImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    thumbnailUrl: { type: String, default: '' },
    alt: { type: String, default: '' },
    caption: { type: String, default: '' },
    roomType: { type: String, default: 'other' },
    storedName: { type: String, default: '' },
    isCover: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    isExternal: { type: Boolean, default: false },
  },
  { _id: true }
);

const specSectionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    icon: { type: String, default: 'CheckCircle2' },
    items: { type: [String], default: [] },
    isExtra: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const privateDocSchema = new mongoose.Schema(
  {
    documentType: { type: String, required: true, trim: true },
    originalName: { type: String, required: true, trim: true },
    storedName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const moderationHistorySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    reason: { type: String, default: '' },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    propertyCode: {
      type: String,
      unique: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    unitIdentifier: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      index: true,
    },
    projectName: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      maxlength: 180,
    },
    description: {
      type: String,
      required: [true, 'Property description is required'],
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PropertyCategory',
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    listingPurpose: {
      type: String,
      enum: ['For Sale', 'For Rent', 'For Lease', 'Pending Confirmation'],
      default: 'For Sale',
      index: true,
    },
    // Null/0 allowed for actual properties whose price is pending admin confirmation ("Price on Request")
    price: {
      type: Number,
      default: null,
      min: [0, 'Price cannot be negative'],
      index: true,
    },
    negotiable: {
      type: Boolean,
      default: false,
    },
    location: {
      address: { type: String, trim: true, default: '' },
      locality: { type: String, trim: true, default: '', index: true },
      city: { type: String, trim: true, default: '', index: true },
      state: { type: String, trim: true, default: '', index: true },
      pinCode: { type: String, trim: true, default: '' },
      coordinates: {
        lat: { type: Number, default: null },
        lng: { type: Number, default: null },
      },
    },
    specs: {
      area: { type: Number, default: null, min: [0, 'Area cannot be negative'] },
      areaUnit: {
        type: String,
        enum: ['Sq. Ft.', 'Sq. Yd.', 'Sq. M.', 'Acres', 'Bigha'],
        default: 'Sq. Ft.',
      },
      carpetArea: { type: Number, default: null },
      builtUpArea: { type: Number, default: null },
      plotArea: { type: Number, default: null },
      bedrooms: { type: Number, default: null, min: 0 },
      bathrooms: { type: Number, default: null, min: 0 },
      balconies: { type: Number, default: null, min: 0 },
      floorNumber: { type: String, default: '' },
      totalFloors: { type: String, default: '' },
      furnishingStatus: {
        type: String,
        enum: ['Unfurnished', 'Semi-Furnished', 'Fully Furnished', 'N/A'],
        default: 'N/A',
      },
      facing: {
        type: String,
        enum: ['North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West', ''],
        default: '',
      },
      parking: { type: String, default: '' },
      constructionStatus: {
        type: String,
        enum: ['Ready to Move', 'Under Construction', 'New Launch', 'Resale', 'N/A'],
        default: 'N/A',
      },
      possessionDate: { type: String, default: '' },
      reraNumber: { type: String, default: '', trim: true },
    },
    specificationTemplate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SpecificationTemplate',
      default: null,
    },
    structuredSpecifications: {
      type: [specSectionSchema],
      default: [],
    },
    extraSpecifications: {
      type: [String],
      default: [],
    },
    extraSpecificationsNote: {
      type: String,
      default: '',
    },
    specsCustomized: {
      type: Boolean,
      default: false,
    },
    amenities: {
      type: [String],
      default: [],
    },
    nearbyFacilities: {
      type: [String],
      default: [],
    },
    images: {
      type: [propertyImageSchema],
      default: [],
    },
    videoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    privateDocuments: {
      type: [privateDocSchema],
      default: [],
      select: false,
    },
    ownershipDeclaration: {
      type: Boolean,
      default: false,
    },
    approvalStatus: {
      type: String,
      enum: [
        'Draft',
        'Pending Approval',
        'Under Review',
        'Approved',
        'Rejected',
        'Resubmission Required',
      ],
      default: 'Pending Approval',
      index: true,
    },
    publicationStatus: {
      type: String,
      enum: ['Published', 'Unpublished', 'Archived'],
      default: 'Unpublished',
      index: true,
    },
    availabilityStatus: {
      type: String,
      enum: ['Available', 'Under Construction', 'Ready to Move', 'Reserved', 'Sold', 'Rented', 'Contact for Details'],
      default: 'Contact for Details',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isVerifiedListing: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActualImport: {
      type: Boolean,
      default: false,
      index: true,
    },
    missingInfoNotes: {
      type: [String],
      default: [],
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    removalRequested: {
      type: Boolean,
      default: false,
    },
    removalReason: {
      type: String,
      default: '',
    },
    requestedStatusChange: {
      type: String,
      enum: ['', 'Sold', 'Rented'],
      default: '',
    },
    transactionNote: {
      type: String,
      default: '',
    },
    viewsCount: {
      type: Number,
      default: 0,
    },
    verificationHistory: {
      type: [moderationHistorySchema],
      default: [],
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

propertySchema.index({
  title: 'text',
  description: 'text',
  projectName: 'text',
  'location.city': 'text',
  'location.locality': 'text',
  'location.state': 'text',
});
propertySchema.index({ approvalStatus: 1, publicationStatus: 1, listingPurpose: 1, price: 1 });
propertySchema.index({ approvalStatus: 1, publicationStatus: 1, 'location.city': 1, category: 1 });

propertySchema.pre('save', function generateCode(next) {
  if (!this.propertyCode) {
    const suffix = Math.floor(100000 + Math.random() * 900000);
    this.propertyCode = `CXP-${suffix}`;
  }
  next();
});

module.exports = mongoose.model('Property', propertySchema);
