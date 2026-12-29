const mongoose = require('mongoose');

const websiteContentSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'site_content',
      unique: true,
    },
    hero: {
      heading: {
        type: String,
        default: 'Discover Exceptional Properties. Find Your Perfect Space.',
      },
      subheading: {
        type: String,
        default:
          'Explore premium homes, residential plots, commercial spaces, and investment opportunities with Coxora Estate.',
      },
      backgroundImage: {
        type: String,
        default:
          'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1920&q=85',
      },
    },
    about: {
      heading: { type: String, default: 'Refined Real Estate Advisory' },
      summary: {
        type: String,
        default:
          'Coxora Estate connects discerning buyers, tenants, and verified property owners across India through a curated, transparent, and document-verified property platform.',
      },
      mission: {
        type: String,
        default:
          'To bring trust, architectural appreciation, and structured verification to every residential and commercial property journey.',
      },
      vision: {
        type: String,
        default:
          'To become India’s most trusted destination for curated luxury residences, land parcels, and commercial investments.',
      },
    },
    contact: {
      officeAddress: {
        type: String,
        default: '',
      },
      businessEmail: {
        type: String,
        default: '',
      },
      phonePrimary: {
        type: String,
        default: '+91 95409 80763',
      },
      phoneSecondary: {
        type: String,
        default: '+91 95286 21934',
      },
      workingHours: {
        type: String,
        default: 'Mon – Sat, 10:00 AM – 7:00 PM IST',
      },
    },
    socialLinks: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      youtube: { type: String, default: '' },
      twitter: { type: String, default: '' },
    },
    footer: {
      tagline: {
        type: String,
        default: 'Curated Luxury Residences, Plots & Commercial Investments.',
      },
      copyrightText: {
        type: String,
        default: '© Coxora Estate. All rights reserved.',
      },
      disclaimer: {
        type: String,
        default:
          'All owner-submitted listings undergo mandatory document verification and administrative approval prior to publication.',
      },
    },
    highlights: {
      type: [
        {
          label: String,
          value: String,
        },
      ],
      default: [],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WebsiteContent', websiteContentSchema);
