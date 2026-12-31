const Property = require('../models/Property');
const asyncHandler = require('../utils/asyncHandler');

const SITE_ORIGIN = 'https://coxoraestate.com';
const STATIC_PATHS = [
  '/',
  '/about',
  '/contact',
  '/sell',
  '/list-property',
  '/privacy-policy',
  '/terms-and-conditions',
];

const escapeXml = (value) =>
  String(value).replace(/[<>&'"]/g, (character) => {
    const entities = {
      '<': '&lt;',
      '>': '&gt;',
      '&': '&amp;',
      "'": '&apos;',
      '"': '&quot;',
    };
    return entities[character];
  });

const sitemapController = asyncHandler(async (_req, res) => {
  const properties = await Property.find({
    approvalStatus: 'Approved',
    publicationStatus: 'Published',
  })
    .select('slug updatedAt listingPurpose location.city')
    .sort({ updatedAt: -1 })
    .limit(50000)
    .lean();

  const paths = [...STATIC_PATHS];
  if (properties.length) paths.push('/properties');
  if (
    properties.some(
      (property) =>
        property.listingPurpose === 'For Sale' &&
        property.location?.city?.trim().toLowerCase() === 'noida'
    )
  ) {
    paths.push('/buy');
  }
  if (
    properties.some(
      (property) =>
        property.listingPurpose === 'For Rent' &&
        property.location?.city?.trim().toLowerCase() === 'noida'
    )
  ) {
    paths.push('/rent');
  }

  const staticEntries = paths.map(
    (path) => `  <url><loc>${escapeXml(`${SITE_ORIGIN}${path}`)}</loc></url>`
  );
  const propertyEntries = properties
    .filter((property) => property.slug)
    .map((property) => {
      const location = `${SITE_ORIGIN}/properties/${encodeURIComponent(property.slug)}`;
      const lastModified = property.updatedAt
        ? `\n    <lastmod>${new Date(property.updatedAt).toISOString()}</lastmod>`
        : '';
      return `  <url>\n    <loc>${escapeXml(location)}</loc>${lastModified}\n  </url>`;
    });

  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      `${[...staticEntries, ...propertyEntries].join('\n')}\n` +
      `</urlset>`
  );
});

module.exports = sitemapController;
