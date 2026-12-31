import { useEffect } from 'react';

const SITE_ORIGIN = 'https://coxoraestate.com';

function getMeta(attribute, value) {
  const selector = `meta[${attribute}="${value}"]`;
  let element = document.head.querySelector(selector);

  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, value);
    document.head.appendChild(element);
  }

  return element;
}

function getSocialImageUrl(image) {
  if (!image) return `${SITE_ORIGIN}/assets/logo/coxora-estate-header.png`;

  const imageUrl = new URL(image, SITE_ORIGIN);
  return imageUrl.pathname.startsWith('/uploads/')
    ? new URL(`${imageUrl.pathname}${imageUrl.search}`, SITE_ORIGIN).toString()
    : imageUrl.toString();
}

export function usePageSEO({
  title,
  description,
  path,
  robots = 'index,follow',
  schema,
  ogType = 'website',
  image,
  imageAlt = 'Coxora Estate',
}) {
  const schemaMarkup = schema ? JSON.stringify(schema) : '';

  useEffect(() => {
    const canonicalUrl = new URL(path, SITE_ORIGIN).toString();
    const socialImageUrl = getSocialImageUrl(image);

    document.title = title;
    getMeta('name', 'description').setAttribute('content', description);
    getMeta('name', 'robots').setAttribute('content', robots);
    getMeta('property', 'og:title').setAttribute('content', title);
    getMeta('property', 'og:description').setAttribute('content', description);
    getMeta('property', 'og:type').setAttribute('content', ogType);
    getMeta('property', 'og:url').setAttribute('content', canonicalUrl);
    getMeta('property', 'og:site_name').setAttribute('content', 'Coxora Estate');
    getMeta('property', 'og:locale').setAttribute('content', 'en_IN');
    getMeta('property', 'og:image').setAttribute('content', socialImageUrl);
    getMeta('property', 'og:image:alt').setAttribute('content', imageAlt);
    getMeta('name', 'twitter:card').setAttribute('content', 'summary_large_image');
    getMeta('name', 'twitter:title').setAttribute('content', title);
    getMeta('name', 'twitter:description').setAttribute('content', description);
    getMeta('name', 'twitter:image').setAttribute('content', socialImageUrl);
    getMeta('name', 'twitter:image:alt').setAttribute('content', imageAlt);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    let schemaElement = document.head.querySelector('#page-structured-data');
    if (schemaMarkup) {
      if (!schemaElement) {
        schemaElement = document.createElement('script');
        schemaElement.id = 'page-structured-data';
        schemaElement.type = 'application/ld+json';
        document.head.appendChild(schemaElement);
      }
      schemaElement.textContent = schemaMarkup;
    } else {
      schemaElement?.remove();
    }
  }, [title, description, path, robots, schemaMarkup, ogType, image, imageAlt]);
}
