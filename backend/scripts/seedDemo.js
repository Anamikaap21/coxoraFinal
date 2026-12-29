const slugify = require('slugify');
const connectDB = require('../config/db');
const User = require('../models/User');
const PropertyCategory = require('../models/PropertyCategory');
const Location = require('../models/Location');
const Property = require('../models/Property');
const WebsiteContent = require('../models/WebsiteContent');
const Settings = require('../models/Settings');
const Testimonial = require('../models/Testimonial');
const Banner = require('../models/Banner');

const CATEGORIES = [
  { name: 'Residential Apartments', group: 'Residential', icon: 'Building2', hasBedrooms: true, hasFloorDetails: true, hasFurnishing: true, sortOrder: 1 },
  { name: 'Builder Floor Apartments', group: 'Residential', icon: 'Layers', hasBedrooms: true, hasFloorDetails: true, hasFurnishing: true, sortOrder: 2 },
  { name: 'Independent Houses', group: 'Residential', icon: 'Home', hasBedrooms: true, hasFloorDetails: true, hasFurnishing: true, sortOrder: 3 },
  { name: 'Villas', group: 'Residential', icon: 'Castle', hasBedrooms: true, hasFloorDetails: true, hasFurnishing: true, sortOrder: 4 },
  { name: 'Studio Apartments', group: 'Residential', icon: 'DoorOpen', hasBedrooms: true, hasFloorDetails: true, hasFurnishing: true, sortOrder: 5 },
  { name: 'Farmhouses', group: 'Residential', icon: 'Trees', hasBedrooms: true, hasFloorDetails: false, hasFurnishing: true, sortOrder: 6 },
  { name: 'Residential Plots', group: 'Plots & Land', icon: 'Map', hasBedrooms: false, hasFloorDetails: false, hasFurnishing: false, sortOrder: 7 },
  { name: 'Commercial Plots', group: 'Plots & Land', icon: 'Landmark', hasBedrooms: false, hasFloorDetails: false, hasFurnishing: false, sortOrder: 8 },
  { name: 'Agricultural Land', group: 'Plots & Land', icon: 'Sprout', hasBedrooms: false, hasFloorDetails: false, hasFurnishing: false, sortOrder: 9 },
  { name: 'Commercial Properties', group: 'Commercial', icon: 'Building', hasBedrooms: false, hasFloorDetails: true, hasFurnishing: true, sortOrder: 10 },
  { name: 'Office Spaces', group: 'Commercial', icon: 'Briefcase', hasBedrooms: false, hasFloorDetails: true, hasFurnishing: true, sortOrder: 11 },
  { name: 'Shops and Showrooms', group: 'Commercial', icon: 'Store', hasBedrooms: false, hasFloorDetails: true, hasFurnishing: false, sortOrder: 12 },
  { name: 'Warehouses', group: 'Commercial', icon: 'Warehouse', hasBedrooms: false, hasFloorDetails: false, hasFurnishing: false, sortOrder: 13 },
];

const LOCATIONS = [
  {
    city: 'Gurugram',
    state: 'Haryana',
    localities: ['DLF Phase 5', 'Golf Course Road', 'Sohna Road', 'Sector 43', 'Cyber City'],
    image: 'https://images.unsplash.com/photo-1582407947304-fd86f028f716?auto=format&fit=crop&w=900&q=80',
    description: 'Premier corporate hubs and ultra-luxury golf-facing residences.',
    isFeatured: true,
  },
  {
    city: 'Mumbai',
    state: 'Maharashtra',
    localities: ['Bandra West', 'Worli', 'Powai', 'Lower Parel', 'Juhu'],
    image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=900&q=80',
    description: 'Sea-facing penthouses, sky villas, and iconic commercial towers.',
    isFeatured: true,
  },
  {
    city: 'Bengaluru',
    state: 'Karnataka',
    localities: ['Indiranagar', 'Koramangala', 'Whitefield', 'Sadashivanagar', 'HSR Layout'],
    image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=900&q=80',
    description: 'Garden villas, contemporary apartments, and tech-corridor offices.',
    isFeatured: true,
  },
  {
    city: 'New Delhi',
    state: 'Delhi',
    localities: ['Vasant Vihar', 'Defence Colony', 'Greater Kailash II', 'Panchsheel Park'],
    image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=900&q=80',
    description: 'Heritage bungalows, luxury builder floors, and prime diplomatic enclaves.',
    isFeatured: true,
  },
  {
    city: 'Noida',
    state: 'Uttar Pradesh',
    localities: ['Sector 150', 'Sector 44', 'Noida Expressway', 'Sector 128'],
    image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80',
    description: 'Planned expressway townships, residential plots, and modern offices.',
    isFeatured: true,
  },
  {
    city: 'Pune',
    state: 'Maharashtra',
    localities: ['Koregaon Park', 'Kalyani Nagar', 'Baner', 'Hinjawadi'],
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
    description: 'Architectural villas and serene gated residential communities.',
    isFeatured: false,
  },
];

const DEMO_PROPERTIES = [
  {
    title: 'Aurelia Sky Residence — 4 BHK Golf View Apartment',
    cat: 'Residential Apartments',
    purpose: 'For Sale',
    price: 48500000,
    city: 'Gurugram',
    state: 'Haryana',
    locality: 'Golf Course Road',
    address: 'Sector 42, Golf Course Road, Gurugram (Demo Listing)',
    area: 3450,
    areaUnit: 'Sq. Ft.',
    bedrooms: 4,
    bathrooms: 5,
    balconies: 3,
    floorNumber: '18',
    totalFloors: '32',
    furnishingStatus: 'Semi-Furnished',
    facing: 'North-East',
    parking: '3 Covered',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Ready to Move',
    isFeatured: true,
    img: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Swimming Pool', 'Clubhouse', '24x7 Security', 'Private Elevator', 'Gymnasium', 'Power Backup', 'Landscaped Gardens'],
    desc: 'Demonstration luxury apartment featuring expansive glass facades overlooking manicured greens, Italian marble flooring, modular chef kitchen, and concierge services.',
  },
  {
    title: 'The Verandah — 3 BHK Luxury Builder Floor',
    cat: 'Builder Floor Apartments',
    purpose: 'For Sale',
    price: 36500000,
    city: 'New Delhi',
    state: 'Delhi',
    locality: 'Greater Kailash II',
    address: 'Block M, Greater Kailash II, New Delhi (Demo Listing)',
    area: 2700,
    areaUnit: 'Sq. Ft.',
    bedrooms: 3,
    bathrooms: 4,
    balconies: 2,
    floorNumber: '2',
    totalFloors: '4',
    furnishingStatus: 'Fully Furnished',
    facing: 'East',
    parking: '2 Stilt Covered',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Ready to Move',
    isFeatured: true,
    img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Private Lift', 'Stilt Parking', 'Modular Kitchen', 'CCTV Security', 'VRV Air Conditioning'],
    desc: 'Demonstration architect-designed builder floor in South Delhi offering sunlit interiors, dedicated lift lobby, and bespoke brass hardware.',
  },
  {
    title: 'Solstice Courtyard Villa — 5 BHK Private Pool Estate',
    cat: 'Villas',
    purpose: 'For Sale',
    price: 89000000,
    city: 'Bengaluru',
    state: 'Karnataka',
    locality: 'Whitefield',
    address: 'Palm Meadows Enclave, Whitefield, Bengaluru (Demo Listing)',
    area: 5200,
    areaUnit: 'Sq. Ft.',
    bedrooms: 5,
    bathrooms: 6,
    balconies: 4,
    floorNumber: 'G+2',
    totalFloors: '3',
    furnishingStatus: 'Semi-Furnished',
    facing: 'North',
    parking: '4 Covered',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Available',
    isFeatured: true,
    img: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Private Pool', 'Home Theatre', 'Landscaped Lawn', 'Gated Community', 'Solar Backup', 'Servant Quarters'],
    desc: 'Demonstration contemporary courtyard villa surrounded by mature tropical landscaping, double-height living pavilion, and private lap pool.',
  },
  {
    title: 'Sea Breeze Horizon — 3 BHK Sea-Facing Residence',
    cat: 'Residential Apartments',
    purpose: 'For Rent',
    price: 225000,
    city: 'Mumbai',
    state: 'Maharashtra',
    locality: 'Worli',
    address: 'Annie Besant Road, Worli, Mumbai (Demo Listing)',
    area: 1950,
    areaUnit: 'Sq. Ft.',
    bedrooms: 3,
    bathrooms: 3,
    balconies: 2,
    floorNumber: '24',
    totalFloors: '40',
    furnishingStatus: 'Fully Furnished',
    facing: 'West',
    parking: '2 Covered',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Available',
    isFeatured: true,
    img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Sea View Deck', 'Infinity Pool', 'Concierge', 'Fitness Studio', 'Valet Parking', '24x7 Security'],
    desc: 'Demonstration rental residence with uninterrupted Arabian Sea views, refined neutral interiors, and immediate access to South Mumbai business hubs.',
  },
  {
    title: 'Prime Corner Residential Plot — Expressway Township',
    cat: 'Residential Plots',
    purpose: 'For Sale',
    price: 24000000,
    city: 'Noida',
    state: 'Uttar Pradesh',
    locality: 'Sector 150',
    address: 'Sector 150, Noida Expressway (Demo Listing)',
    area: 300,
    areaUnit: 'Sq. Yd.',
    bedrooms: null,
    bathrooms: null,
    balconies: null,
    furnishingStatus: 'N/A',
    facing: 'North-East',
    parking: 'Open Plot',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Available',
    isFeatured: true,
    img: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Gated Entry', 'Wide 18m Road', 'Underground Utilities', 'Park Facing', 'Street Lighting'],
    desc: 'Demonstration freehold corner residential plot situated within a green low-density township along the Noida Expressway.',
  },
  {
    title: 'Arterial Highway Commercial Plot — Development Parcel',
    cat: 'Commercial Plots',
    purpose: 'For Sale',
    price: 115000000,
    city: 'Gurugram',
    state: 'Haryana',
    locality: 'Sohna Road',
    address: 'Sector 48 Commercial Belt, Sohna Road (Demo Listing)',
    area: 800,
    areaUnit: 'Sq. Yd.',
    bedrooms: null,
    bathrooms: null,
    balconies: null,
    furnishingStatus: 'N/A',
    facing: 'East',
    parking: 'Frontage Access',
    constructionStatus: 'N/A',
    availabilityStatus: 'Available',
    isFeatured: false,
    img: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Main Road Frontage', 'High Visibility', 'Power Substation Nearby', 'Ample Parking Scope'],
    desc: 'Demonstration commercial land parcel suited for boutique office headquarters, flagship showroom, or mixed-use hospitality concept.',
  },
  {
    title: 'Apex Executive Floor — Grade-A Office Space',
    cat: 'Office Spaces',
    purpose: 'For Lease',
    price: 380000,
    city: 'Gurugram',
    state: 'Haryana',
    locality: 'Cyber City',
    address: 'Tower B, Cyber City Corridor, Gurugram (Demo Listing)',
    area: 4200,
    areaUnit: 'Sq. Ft.',
    bedrooms: null,
    bathrooms: 4,
    balconies: null,
    floorNumber: '11',
    totalFloors: '22',
    furnishingStatus: 'Fully Furnished',
    facing: 'North',
    parking: '6 Reserved',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Available',
    isFeatured: true,
    img: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Conference Suites', '100% Power Backup', 'High-Speed Elevators', 'Central HVAC', 'Biometric Access', 'Cafeteria'],
    desc: 'Demonstration Grade-A plug-and-play office floor featuring boardroom, executive cabins, acoustic phone booths, and collaborative lounges.',
  },
  {
    title: 'Indiranagar Boutique Residence — 2 BHK For Rent',
    cat: 'Residential Apartments',
    purpose: 'For Rent',
    price: 78000,
    city: 'Bengaluru',
    state: 'Karnataka',
    locality: 'Indiranagar',
    address: '100 Feet Road Enclave, Indiranagar (Demo Listing)',
    area: 1320,
    areaUnit: 'Sq. Ft.',
    bedrooms: 2,
    bathrooms: 2,
    balconies: 2,
    floorNumber: '4',
    totalFloors: '6',
    furnishingStatus: 'Fully Furnished',
    facing: 'East',
    parking: '1 Covered',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Available',
    isFeatured: false,
    img: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Power Backup', 'Security', 'Gymnasium', 'High-Speed Fibre Ready'],
    desc: 'Demonstration rental residence steps from cafés and metro access, curated with warm oak finishes and ample cross ventilation.',
  },
  {
    title: 'Koregaon Park Sanctuary — 4 BHK Independent House',
    cat: 'Independent Houses',
    purpose: 'For Sale',
    price: 62000000,
    city: 'Pune',
    state: 'Maharashtra',
    locality: 'Koregaon Park',
    address: 'Lane 7, Koregaon Park, Pune (Demo Listing)',
    area: 4100,
    areaUnit: 'Sq. Ft.',
    bedrooms: 4,
    bathrooms: 5,
    balconies: 3,
    floorNumber: 'G+1',
    totalFloors: '2',
    furnishingStatus: 'Semi-Furnished',
    facing: 'South-East',
    parking: '3 Covered',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Ready to Move',
    isFeatured: false,
    img: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Private Garden', 'Rainwater Harvesting', 'Terrace Lounge', 'Security Cabin'],
    desc: 'Demonstration standalone bungalow nestled inside a tree-lined residential lane with wraparound veranda and quiet garden courtyard.',
  },
  {
    title: 'Bandra West Studio Loft — Furnished Rental',
    cat: 'Studio Apartments',
    purpose: 'For Rent',
    price: 92000,
    city: 'Mumbai',
    state: 'Maharashtra',
    locality: 'Bandra West',
    address: 'Pali Hill Vicinity, Bandra West (Demo Listing)',
    area: 680,
    areaUnit: 'Sq. Ft.',
    bedrooms: 1,
    bathrooms: 1,
    balconies: 1,
    floorNumber: '6',
    totalFloors: '12',
    furnishingStatus: 'Fully Furnished',
    facing: 'West',
    parking: '1 Open',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Available',
    isFeatured: false,
    img: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Elevator', 'CCTV Security', 'Modular Pantry', 'Concierge Desk'],
    desc: 'Demonstration sunlit studio loft tailored for executives seeking a refined address in Bandra West.',
  },
  {
    title: 'High-Street Flagship Showroom — Prime Corner',
    cat: 'Shops and Showrooms',
    purpose: 'For Rent',
    price: 295000,
    city: 'New Delhi',
    state: 'Delhi',
    locality: 'Defence Colony',
    address: 'Main Market Frontage, Defence Colony (Demo Listing)',
    area: 1800,
    areaUnit: 'Sq. Ft.',
    bedrooms: null,
    bathrooms: 2,
    balconies: null,
    floorNumber: 'Ground',
    totalFloors: '3',
    furnishingStatus: 'Unfurnished',
    facing: 'North',
    parking: 'Public Market Parking',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Available',
    isFeatured: false,
    img: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Glass Frontage', 'High Footfall', '3-Phase Power', 'Storage Mezzanine'],
    desc: 'Demonstration ground-floor flagship retail showroom suited for luxury apparel, design galleries, or jewelry boutiques.',
  },
  {
    title: 'Greenacre Retreat — 2 Acre Weekend Farmhouse',
    cat: 'Farmhouses',
    purpose: 'For Sale',
    price: 74000000,
    city: 'Gurugram',
    state: 'Haryana',
    locality: 'Sohna Road',
    address: 'Aravalli Foothills, Sohna Road (Demo Listing)',
    area: 2,
    areaUnit: 'Acres',
    bedrooms: 4,
    bathrooms: 5,
    balconies: 2,
    furnishingStatus: 'Fully Furnished',
    facing: 'East',
    parking: '6 Open',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Available',
    isFeatured: false,
    img: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Orchard', 'Swimming Pool', 'Outdoor Pavilion', 'Borewell', 'Boundary Wall'],
    desc: 'Demonstration estate farmhouse framed by Aravalli views, private orchard lawns, and an entertaining pergola.',
  },
  {
    title: 'Powai Lakeview Terrace — 3 BHK Under Construction',
    cat: 'Residential Apartments',
    purpose: 'For Sale',
    price: 39000000,
    city: 'Mumbai',
    state: 'Maharashtra',
    locality: 'Powai',
    address: 'Hiranandani Ridge, Powai (Demo Listing)',
    area: 2150,
    areaUnit: 'Sq. Ft.',
    bedrooms: 3,
    bathrooms: 3,
    balconies: 2,
    floorNumber: '16',
    totalFloors: '28',
    furnishingStatus: 'Unfurnished',
    facing: 'North-East',
    parking: '2 Covered',
    constructionStatus: 'Under Construction',
    availabilityStatus: 'Under Construction',
    isFeatured: false,
    img: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Rooftop Lounge', 'Sky Gymnasium', 'Jogging Track', 'Kids Play Zone', 'EV Charging'],
    desc: 'Demonstration upcoming lake-facing tower featuring generous corner decks and eco-certified architecture.',
  },
  {
    title: 'Panchsheel Park — 4 BHK Builder Floor For Rent',
    cat: 'Builder Floor Apartments',
    purpose: 'For Rent',
    price: 185000,
    city: 'New Delhi',
    state: 'Delhi',
    locality: 'Panchsheel Park',
    address: 'North Block, Panchsheel Park (Demo Listing)',
    area: 3100,
    areaUnit: 'Sq. Ft.',
    bedrooms: 4,
    bathrooms: 4,
    balconies: 3,
    floorNumber: '1',
    totalFloors: '4',
    furnishingStatus: 'Semi-Furnished',
    facing: 'North',
    parking: '2 Covered',
    constructionStatus: 'Ready to Move',
    availabilityStatus: 'Available',
    isFeatured: false,
    img: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80',
    amenities: ['Private Lift', 'Park View', 'Servant Quarter', '24x7 Security'],
    desc: 'Demonstration expansive first-floor residence overlooking a landscaped neighbourhood park with serene interiors.',
  },
];

const run = async () => {
  await connectDB();

  if (process.argv.includes('--clear')) {
    const res = await Property.deleteMany({ isDemo: true });
    console.log(`Removed ${res.deletedCount} demo properties.`);
    process.exit(0);
  }

  const admin = await User.findOne({ role: 'admin' });
  const creatorId = admin ? admin._id : (await User.findOne())?._id;
  if (!creatorId) {
    console.log('No admin or user found. Run `npm run init-admin` first so demo properties have a createdBy reference.');
    process.exit(1);
  }

  // Upsert categories
  const catMap = {};
  for (const cat of CATEGORIES) {
    const slug = slugify(cat.name, { lower: true, strict: true });
    const doc = await PropertyCategory.findOneAndUpdate(
      { slug },
      { ...cat, slug, isActive: true },
      { upsert: true, new: true }
    );
    catMap[cat.name] = doc._id;
  }
  console.log(`Seeded ${CATEGORIES.length} property categories.`);

  // Upsert locations
  for (const loc of LOCATIONS) {
    await Location.findOneAndUpdate(
      { city: loc.city, state: loc.state },
      { ...loc, isActive: true },
      { upsert: true, new: true }
    );
  }
  console.log(`Seeded ${LOCATIONS.length} locations.`);

  // Default website content & settings
  await WebsiteContent.findOneAndUpdate(
    { key: 'site_content' },
    { key: 'site_content' },
    { upsert: true, new: true }
  );
  await Settings.findOneAndUpdate(
    { key: 'platform_settings' },
    { key: 'platform_settings' },
    { upsert: true, new: true }
  );

  // Sample hero banner (if none exists)
  if ((await Banner.countDocuments()) === 0) {
    await Banner.create({
      title: 'Discover Exceptional Properties. Find Your Perfect Space.',
      subtitle: 'Explore premium homes, residential plots, commercial spaces, and investment opportunities with Coxora Estate.',
      imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1920&q=85',
      ctaText: 'Explore Properties',
      ctaLink: '/properties',
      placement: 'hero',
      sortOrder: 1,
      isActive: true,
    });
  }

  // Note: No fabricated real customer testimonials seeded as real reviews.
  // Clear placeholder message can be replaced in Admin > Testimonials.
  const existingTestimonials = await Testimonial.countDocuments();
  console.log(`Testimonials present: ${existingTestimonials} (managed via Admin Panel).`);

  // Seed clearly-marked demo properties
  let created = 0;
  for (const p of DEMO_PROPERTIES) {
    const slug = `${slugify(p.title, { lower: true, strict: true }).slice(0, 65)}-demo`;
    const exists = await Property.exists({ slug });
    if (exists) continue;

    await Property.create({
      slug,
      title: p.title,
      description: p.desc,
      category: catMap[p.cat],
      owner: null,
      createdBy: creatorId,
      listingPurpose: p.purpose,
      price: p.price,
      negotiable: true,
      location: {
        address: p.address,
        city: p.city,
        state: p.state,
        locality: p.locality,
        pinCode: '',
      },
      specs: {
        area: p.area,
        areaUnit: p.areaUnit,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        balconies: p.balconies,
        floorNumber: p.floorNumber || '',
        totalFloors: p.totalFloors || '',
        furnishingStatus: p.furnishingStatus,
        facing: p.facing,
        parking: p.parking,
        constructionStatus: p.constructionStatus,
        reraNumber: '',
      },
      amenities: p.amenities,
      nearbyFacilities: ['Metro Connectivity', 'Hospitals', 'International Schools', 'Retail & Dining'],
      images: [
        {
          url: p.img,
          isCover: true,
          order: 0,
          isExternal: true,
        },
      ],
      approvalStatus: 'Approved',
      publicationStatus: 'Published',
      availabilityStatus: p.availabilityStatus,
      isFeatured: p.isFeatured,
      isVerifiedListing: false,
      isDemo: true,
      publishedAt: new Date(),
    });
    created += 1;
  }

  console.log(`Seeded ${created} new demo properties (all labelled isDemo: true).`);
  process.exit(0);
};

run().catch((err) => {
  console.error('Demo seed failed:', err.message);
  process.exit(1);
});
