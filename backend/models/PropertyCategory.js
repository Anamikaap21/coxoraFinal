const mongoose = require('mongoose');

const propertyCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    icon: {
      type: String,
      default: 'Building2',
    },
    image: {
      type: String,
      default: '',
    },
    group: {
      type: String,
      enum: ['Residential', 'Plots & Land', 'Commercial'],
      default: 'Residential',
    },
    hasBedrooms: {
      type: Boolean,
      default: true,
    },
    hasFloorDetails: {
      type: Boolean,
      default: true,
    },
    hasFurnishing: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PropertyCategory', propertyCategorySchema);
