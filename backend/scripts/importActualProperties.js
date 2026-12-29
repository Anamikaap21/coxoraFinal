const slugify = require('slugify');
const connectDB = require('../config/db');
const User = require('../models/User');
const PropertyCategory = require('../models/PropertyCategory');
const SpecificationTemplate = require('../models/SpecificationTemplate');
const Property = require('../models/Property');

const COMMON_SECTIONS = [
  {
    key: 'structure',
    title: 'Structure',
    icon: 'Building2',
    order: 1,
    items: [
      'Earthquake-resistant RCC frame structure.',
      'External finish with a combination of long-lasting paint.',
    ],
  },
  {
    key: 'drawing_dining',
    title: 'Drawing and Dining Room',
    icon: 'Sofa',
    order: 2,
    items: [
      'Vitrified tile flooring.',
      'Walls plastered and painted with pleasing shades of O.B.D.',
      'Ceiling plastered and painted with pleasing shades of O.B.D.',
    ],
  },
  {
    key: 'kitchen',
    title: 'Kitchen',
    icon: 'UtensilsCrossed',
    order: 3,
    items: [
      'Vitrified tile flooring.',
      'Semi-modular kitchen.',
      'Ceramic glazed wall tiles up to two feet above the counter.',
      'Ceiling plastered and painted with pleasing shades of O.B.D.',
      'Pre-polished granite platform with stainless steel sink.',
    ],
  },
  {
    key: 'master_bedroom',
    title: 'Master Bedroom',
    icon: 'BedDouble',
    order: 4,
    items: [
      'Vitrified tile flooring.',
      'Texture paint on the master wall.',
      'Walls plastered and painted with pleasing shades of O.B.D.',
      'Ceiling plastered and painted with pleasing shades of O.B.D.',
    ],
  },
  {
    key: 'other_bedrooms',
    title: 'Other Bedrooms',
    icon: 'BedSingle',
    order: 5,
    items: [
      'Vitrified tile flooring.',
      'Texture paint on the master wall.',
      'Walls plastered and painted with pleasing shades of O.B.D.',
      'Ceiling plastered and painted with pleasing shades of O.B.D.',
    ],
  },
  {
    key: 'balconies',
    title: 'Balconies',
    icon: 'Sun',
    order: 6,
    items: ['Anti-skid ceramic tile flooring.'],
  },
  {
    key: 'toilets',
    title: 'Toilets',
    icon: 'Bath',
    order: 7,
    items: [
      'Anti-skid ceramic tile flooring.',
      'Ceramic wall tiles up to door level or seven feet.',
      'Chrome-plated ISI-marked taps and fittings.',
      'Wash basin and W.C. in all toilets.',
      'Provision for hot and cold water systems.',
    ],
  },
  {
    key: 'doors_windows',
    title: 'Doors and Windows',
    icon: 'DoorOpen',
    order: 8,
    items: [
      'Seasoned hardwood entrance door frame.',
      'Hardwood shutter with designer laminate panelling.',
      'Internal flush door shutters with laminates.',
      'External doors and windows with stain-painted finish, as described in the supplied brochure.',
    ],
  },
  {
    key: 'staircases',
    title: 'Staircases',
    icon: 'Footprints',
    order: 9,
    items: [
      'Combination of green and white marble flooring.',
      'Walls plastered and painted with pleasing shades of O.B.D.',
      'Ceiling plastered and painted with pleasing shades of O.B.D.',
    ],
  },
  {
    key: 'electrical',
    title: 'Electrical',
    icon: 'Zap',
    order: 10,
    items: [
      'Concealed copper wiring in bedrooms, drawing room, dining room, toilets, and kitchen.',
      'Modular switches and sockets.',
      'Intercom facility.',
      'Provision for DTH connection.',
    ],
  },
  {
    key: 'lift_lobby',
    title: 'Lift Lobby',
    icon: 'ArrowUpDown',
    order: 11,
    items: [
      'Combination of green and white marble flooring.',
      'Walls plastered and painted with pleasing shades of O.B.D.',
      'One high-speed elevator in apartments.',
    ],
  },
];

const EXTRA_SPECIFICATIONS = [
  'Fully modular kitchen woodwork with designer laminates.',
  'Modular bedroom cupboards.',
  'Bedroom wall texture.',
  'False ceiling.',
];

const EXTRA_NOTE =
  'These extra specifications are listed separately in the brochure and may vary by unit. Confirm inclusion for this unit with Coxora Estate.';

const imgObj = (unit, num, roomType, caption, isCover = false, order = 0) => {
  const padded = String(num).padStart(2, '0');
  return {
    url: `/uploads/properties/${unit}/image-${padded}.webp`,
    thumbnailUrl: `/uploads/properties/${unit}/thumb-${padded}.webp`,
    alt: `${caption}`,
    caption,
    roomType,
    storedName: `${unit}/image-${padded}.webp`,
    isCover,
    order,
    isExternal: false,
  };
};

const ACTUAL_PROPERTIES = [
  {
    unitIdentifier: 'home-4-1bhk-unit-1',
    slug: 'home-4-1bhk-unit-1',
    projectName: 'Home 4',
    title: 'Home 4 — 1 BHK, Unit 1',
    bedrooms: 1,
    area: null,
    templateSlug: 'home-3-and-home-4-specifications',
    description:
      'Original 1 BHK residential apartment (Unit 1) in Home 4 featuring vitrified tile flooring, semi-modular kitchen with pre-polished granite platform, designer laminate entrance door, intercom and DTH provisions, and a bright balcony view. Price, exact area, floor number, and full address are available on request.',
    images: [
      imgObj('home-4-1bhk-unit-1', 1, 'exterior', 'Home 4 — 1 BHK Unit 1 Exterior Facade', true, 0),
      imgObj('home-4-1bhk-unit-1', 2, 'living', 'Home 4 — 1 BHK Unit 1 Living Room', false, 1),
      imgObj('home-4-1bhk-unit-1', 4, 'living', 'Home 4 — 1 BHK Unit 1 Living & Kitchen Corridor', false, 2),
      imgObj('home-4-1bhk-unit-1', 3, 'bedroom', 'Home 4 — 1 BHK Unit 1 Bedroom with Balcony Access', false, 3),
      imgObj('home-4-1bhk-unit-1', 7, 'kitchen', 'Home 4 — 1 BHK Unit 1 Kitchen', false, 4),
      imgObj('home-4-1bhk-unit-1', 5, 'bathroom', 'Home 4 — 1 BHK Unit 1 Bathroom', false, 5),
      imgObj('home-4-1bhk-unit-1', 6, 'balcony', 'Home 4 — 1 BHK Unit 1 Balcony View', false, 6),
    ],
    missingInfoNotes: [
      'Price pending admin confirmation',
      'Exact area (sq. ft.) pending admin confirmation',
      'Location / address & floor number pending admin confirmation',
      'Bathrooms, balconies & availability pending admin confirmation',
    ],
  },
  {
    unitIdentifier: 'home-4-1bhk-unit-2',
    slug: 'home-4-1bhk-unit-2',
    projectName: 'Home 4',
    title: 'Home 4 — 1 BHK, Unit 2',
    bedrooms: 1,
    area: null,
    templateSlug: 'home-3-and-home-4-specifications',
    description:
      'Original 1 BHK residential apartment (Unit 2) in Home 4 crafted with vitrified tile flooring, textured master wall, semi-modular kitchen with granite platform, sunlit balcony, and modern sanitary fittings. Price, exact area, floor number, and full address are available on request.',
    images: [
      imgObj('home-4-1bhk-unit-2', 3, 'living', 'Home 4 — 1 BHK Unit 2 Living Room', true, 0),
      imgObj('home-4-1bhk-unit-2', 1, 'bedroom', 'Home 4 — 1 BHK Unit 2 Bedroom', false, 1),
      imgObj('home-4-1bhk-unit-2', 2, 'kitchen', 'Home 4 — 1 BHK Unit 2 Kitchen', false, 2),
      imgObj('home-4-1bhk-unit-2', 4, 'balcony', 'Home 4 — 1 BHK Unit 2 Balcony', false, 3),
      imgObj('home-4-1bhk-unit-2', 5, 'bathroom', 'Home 4 — 1 BHK Unit 2 Bathroom', false, 4),
    ],
    missingInfoNotes: [
      'Price pending admin confirmation',
      'Exact area (sq. ft.) pending admin confirmation',
      'Location / address & floor number pending admin confirmation',
      'Confirm whether Unit 1 and Unit 2 are distinct units',
    ],
  },
  {
    unitIdentifier: 'home-2-2bhk-1200',
    slug: 'home-2-2bhk-1200',
    projectName: 'Home 2',
    title: 'Home 2 — 2 BHK, 1200 Sq. Ft.',
    bedrooms: 2,
    area: 1200,
    templateSlug: 'home-2-specifications',
    description:
      'Spacious 1200 Sq. Ft. 2 BHK apartment in Home 2 featuring an earthquake-resistant RCC frame structure, vitrified tile flooring, textured bedroom feature walls, semi-modular kitchen with granite counter, anti-skid balconies and toilets, marble staircases and lift lobby, and concealed copper wiring. Price, floor number, and full address are available on request.',
    images: [
      imgObj('home-2-2bhk-1200', 2, 'living', 'Home 2 — 2 BHK (1200 Sq. Ft.) Drawing & Living Room', true, 0),
      imgObj('home-2-2bhk-1200', 3, 'bedroom', 'Home 2 — 2 BHK (1200 Sq. Ft.) Master Bedroom', false, 1),
      imgObj('home-2-2bhk-1200', 7, 'bedroom', 'Home 2 — 2 BHK (1200 Sq. Ft.) Second Bedroom', false, 2),
      imgObj('home-2-2bhk-1200', 6, 'kitchen', 'Home 2 — 2 BHK (1200 Sq. Ft.) Kitchen', false, 3),
      imgObj('home-2-2bhk-1200', 1, 'balcony', 'Home 2 — 2 BHK (1200 Sq. Ft.) Balcony Seating', false, 4),
      imgObj('home-2-2bhk-1200', 4, 'bathroom', 'Home 2 — 2 BHK (1200 Sq. Ft.) Bathroom 1', false, 5),
      imgObj('home-2-2bhk-1200', 5, 'bathroom', 'Home 2 — 2 BHK (1200 Sq. Ft.) Bathroom 2', false, 6),
    ],
    missingInfoNotes: [
      'Price pending admin confirmation',
      'Location / address & floor number pending admin confirmation',
      'Listing purpose & availability pending admin confirmation',
    ],
  },
  {
    unitIdentifier: 'home-2-2bhk-1100',
    slug: 'home-2-2bhk-1100',
    projectName: 'Home 2',
    title: 'Home 2 — 2 BHK, 1100 Sq. Ft.',
    bedrooms: 2,
    area: 1100,
    templateSlug: 'home-2-specifications',
    description:
      'Well-planned 1100 Sq. Ft. 2 BHK apartment in Home 2 with contemporary facade styling, vitrified tile flooring, textured bedroom walls, granite-counter kitchen, marble lift lobby with high-speed elevator, and full 3D floor layout included in the gallery. Price, floor number, and full address are available on request.',
    images: [
      imgObj('home-2-2bhk-1100', 8, 'living', 'Home 2 — 2 BHK (1100 Sq. Ft.) Living Room', true, 0),
      imgObj('home-2-2bhk-1100', 1, 'exterior', 'Home 2 — 2 BHK (1100 Sq. Ft.) Exterior Facade', false, 1),
      imgObj('home-2-2bhk-1100', 3, 'living', 'Home 2 — 2 BHK (1100 Sq. Ft.) Entry Corridor & Living View', false, 2),
      imgObj('home-2-2bhk-1100', 5, 'bedroom', 'Home 2 — 2 BHK (1100 Sq. Ft.) Master Bedroom', false, 3),
      imgObj('home-2-2bhk-1100', 6, 'bedroom', 'Home 2 — 2 BHK (1100 Sq. Ft.) Second Bedroom', false, 4),
      imgObj('home-2-2bhk-1100', 7, 'kitchen', 'Home 2 — 2 BHK (1100 Sq. Ft.) Kitchen', false, 5),
      imgObj('home-2-2bhk-1100', 4, 'bathroom', 'Home 2 — 2 BHK (1100 Sq. Ft.) Bathroom', false, 6),
      imgObj('home-2-2bhk-1100', 2, 'floorplan', 'Home 2 — 2 BHK (1100 Sq. Ft.) 3D Floor Plan Layout', false, 7),
    ],
    missingInfoNotes: [
      'Price pending admin confirmation',
      'Location / address & floor number pending admin confirmation',
      'Listing purpose & availability pending admin confirmation',
    ],
  },
];

const run = async () => {
  await connectDB();

  let creator = await User.findOne({ role: 'admin' });
  if (!creator) {
    creator = await User.findOne();
  }
  if (!creator) {
    console.error('No user found in database. Run `npm run init-admin` first (or create a user).');
    process.exit(1);
  }

  // Ensure Residential Apartments category exists
  let apartmentCat = await PropertyCategory.findOne({ slug: 'residential-apartments' });
  if (!apartmentCat) {
    apartmentCat = await PropertyCategory.create({
      name: 'Residential Apartments',
      slug: 'residential-apartments',
      group: 'Residential',
      icon: 'Building2',
      hasBedrooms: true,
      hasFloorDetails: true,
      hasFurnishing: true,
      isActive: true,
      sortOrder: 1,
    });
  }

  // Upsert the two reusable specification templates
  const templateDefs = [
    {
      name: 'Home 2 Specifications',
      slug: 'home-2-specifications',
      description: 'Structured brochure specifications for Home 2 (2 BHK apartments).',
      applicableProjects: ['Home 2'],
      sections: COMMON_SECTIONS,
      extraSpecifications: EXTRA_SPECIFICATIONS,
      extraNote: EXTRA_NOTE,
    },
    {
      name: 'Home 3 and Home 4 Specifications',
      slug: 'home-3-and-home-4-specifications',
      description: 'Common structured brochure specifications for Home 3 and Home 4 apartments.',
      applicableProjects: ['Home 3', 'Home 4'],
      sections: COMMON_SECTIONS,
      extraSpecifications: EXTRA_SPECIFICATIONS,
      extraNote: EXTRA_NOTE,
    },
  ];

  const templateMap = {};
  for (const tpl of templateDefs) {
    const doc = await SpecificationTemplate.findOneAndUpdate(
      { slug: tpl.slug },
      { $setOnInsert: tpl },
      { upsert: true, new: true }
    );
    templateMap[tpl.slug] = doc;
    console.log(`Template ready: ${doc.name} (${doc._id})`);
  }

  // Idempotent import: preserve admin-edited fields if record already exists
  let createdCount = 0;
  let existingCount = 0;
  let totalImages = 0;

  for (const p of ACTUAL_PROPERTIES) {
    totalImages += p.images.length;
    const tpl = templateMap[p.templateSlug];
    const existing = await Property.findOne({
      $or: [{ unitIdentifier: p.unitIdentifier }, { slug: p.slug }],
    });

    if (existing) {
      // Preserve admin-edited title, price, location, specs, status, etc.
      // Only attach missing image metadata or template if empty.
      let changed = false;
      if (!existing.images || existing.images.length === 0) {
        existing.images = p.images;
        changed = true;
      }
      if (!existing.specificationTemplate && tpl) {
        existing.specificationTemplate = tpl._id;
        changed = true;
      }
      if (!existing.structuredSpecifications || existing.structuredSpecifications.length === 0) {
        existing.structuredSpecifications = p.bedrooms === 1
          ? COMMON_SECTIONS.filter((s) => s.key !== 'other_bedrooms')
          : COMMON_SECTIONS;
        changed = true;
      }
      if (!existing.extraSpecifications || existing.extraSpecifications.length === 0) {
        existing.extraSpecifications = EXTRA_SPECIFICATIONS;
        changed = true;
      }
      if (changed) await existing.save();
      existingCount += 1;
      console.log(`Preserved existing: ${existing.title} (${existing.images.length} photos)`);
      continue;
    }

    const filteredSections =
      p.bedrooms === 1
        ? COMMON_SECTIONS.filter((s) => s.key !== 'other_bedrooms')
        : COMMON_SECTIONS;

    await Property.create({
      unitIdentifier: p.unitIdentifier,
      slug: p.slug,
      projectName: p.projectName,
      title: p.title,
      description: p.description,
      category: apartmentCat._id,
      owner: null,
      createdBy: creator._id,
      listingPurpose: 'For Sale',
      price: null, // Price on Request until confirmed by admin
      negotiable: false,
      location: {
        address: '',
        locality: '',
        city: '',
        state: '',
        pinCode: '',
      },
      specs: {
        area: p.area,
        areaUnit: 'Sq. Ft.',
        bedrooms: p.bedrooms,
        bathrooms: null,
        balconies: null,
        floorNumber: '',
        totalFloors: '',
        furnishingStatus: 'N/A',
        facing: '',
        parking: '',
        constructionStatus: 'N/A',
        reraNumber: '',
      },
      specificationTemplate: tpl._id,
      structuredSpecifications: filteredSections,
      extraSpecifications: EXTRA_SPECIFICATIONS,
      extraSpecificationsNote: EXTRA_NOTE,
      specsCustomized: false,
      images: p.images,
      approvalStatus: 'Approved',
      publicationStatus: 'Published',
      availabilityStatus: 'Contact for Details',
      isFeatured: true,
      isVerifiedListing: true,
      isDemo: false,
      isActualImport: true,
      missingInfoNotes: p.missingInfoNotes,
      publishedAt: new Date(),
    });

    createdCount += 1;
    console.log(`Imported: ${p.title} (${p.images.length} photos)`);
  }

  console.log('\n=== IMPORT SUMMARY ===');
  console.log(`Created: ${createdCount} | Already existed (preserved): ${existingCount}`);
  console.log(`Total photos mapped across 4 properties: ${totalImages}`);
  process.exit(0);
};

run().catch((err) => {
  console.error('Import failed:', err.message);
  process.exit(1);
});
