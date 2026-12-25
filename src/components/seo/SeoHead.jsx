import { useEffect } from 'react';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '../../data/seoConfig';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!href) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function resolveCanonical(canonical) {
  if (!canonical) return '';
  if (canonical.startsWith('http://') || canonical.startsWith('https://')) {
    return canonical;
  }
  return `${SITE_URL}${canonical.startsWith('/') ? canonical : `/${canonical}`}`;
}

/**
 * Zero-dependency React head manager for title, meta, canonical, Open Graph,
 * Twitter Card, and JSON-LD structured data.
 */
export function SeoHead({
  title,
  description,
  canonical,
  ogType = 'website',
  ogImage = DEFAULT_OG_IMAGE,
  noindex = false,
  jsonLd = null,
}) {
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const resolvedTitle = title || `${SITE_NAME} | Your Business. Our Solutions.`;
    const resolvedDescription =
      description ||
      'Lakshya Corporate Hub delivers HR & recruitment, IT & software development, website engineering, digital marketing, and e-commerce support across India.';
    const resolvedCanonical = noindex ? '' : resolveCanonical(canonical);
    const resolvedImage = ogImage || DEFAULT_OG_IMAGE;

    document.title = resolvedTitle;

    upsertMeta('name', 'description', resolvedDescription);
    upsertMeta(
      'name',
      'robots',
      noindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );

    upsertLink('canonical', resolvedCanonical);

    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:title', resolvedTitle);
    upsertMeta('property', 'og:description', resolvedDescription);
    if (resolvedCanonical) {
      upsertMeta('property', 'og:url', resolvedCanonical);
    }
    upsertMeta('property', 'og:image', resolvedImage);
    upsertMeta('property', 'og:locale', 'en_IN');

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', resolvedTitle);
    upsertMeta('name', 'twitter:description', resolvedDescription);
    upsertMeta('name', 'twitter:image', resolvedImage);

    // Replace any previously injected route JSON-LD scripts.
    document.head
      .querySelectorAll('script[type="application/ld+json"][data-seo-ld="true"]')
      .forEach((node) => node.remove());

    if (serializedJsonLd) {
      const parsed = JSON.parse(serializedJsonLd);
      const schemas = Array.isArray(parsed) ? parsed : [parsed];
      schemas.forEach((schema) => {
        if (!schema || typeof schema !== 'object') return;
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-seo-ld', 'true');
        script.textContent = JSON.stringify(schema);
        document.head.appendChild(script);
      });
    }

    return () => {
      document.head
        .querySelectorAll('script[type="application/ld+json"][data-seo-ld="true"]')
        .forEach((node) => node.remove());
    };
  }, [title, description, canonical, ogType, ogImage, noindex, serializedJsonLd]);

  return null;
}

export default SeoHead;
