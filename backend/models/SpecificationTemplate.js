const mongoose = require('mongoose');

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

const specificationTemplateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Template name is required'],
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
    applicableProjects: {
      type: [String],
      default: [],
    },
    sections: {
      type: [specSectionSchema],
      default: [],
    },
    extraSpecifications: {
      type: [String],
      default: [],
    },
    extraNote: {
      type: String,
      default:
        'Extra specifications are optional/subject to confirmation per individual unit by the administrator.',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SpecificationTemplate', specificationTemplateSchema);
