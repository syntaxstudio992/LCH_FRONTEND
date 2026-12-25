import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_OG_IMAGE, ROUTE_SEO_CONFIG, SITE_NAME } from '../src/data/seoConfig.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const baseIndexPath = path.join(distDir, 'index.html');

function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceOrInsertMeta(html, attrName, attrValue, content) {
  const escaped = escapeHtmlAttr(content);
  const tag = `<meta ${attrName}="${attrValue}" content="${escaped}" />`;
  const regex = new RegExp(
    `<meta\\s+[^>]*${attrName}=["']${attrValue}["'][^>]*>`,
    'i'
  );
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

function replaceOrInsertCanonical(html, href) {
  const escaped = escapeHtmlAttr(href);
  const tag = `<link rel="canonical" href="${escaped}" />`;
  const regex = /<link\s+[^>]*rel=["']canonical["'][^>]*>/i;
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

function replaceJsonLd(html, jsonLd) {
  const cleaned = html.replace(
    /\s*<script\s+type=["']application\/ld\+json["'][^>]*data-seo-ld=["']true["'][^>]*>[\s\S]*?<\/script>/gi,
    ''
  );
  if (!jsonLd) return cleaned;
  const schemas = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
  const scripts = schemas
    .map(
      (schema) =>
        `    <script type="application/ld+json" data-seo-ld="true">${JSON.stringify(schema)}</script>`
    )
    .join('\n');
  return cleaned.replace('</head>', `${scripts}\n  </head>`);
}

function applyRouteMeta(baseHtml, routeConfig) {
  let html = baseHtml;
  const title = routeConfig.title || `${SITE_NAME} | Your Business. Our Solutions.`;
  const description = routeConfig.description || '';
  const canonical = routeConfig.canonical || '';
  const ogType = routeConfig.ogType || 'website';
  const ogImage = routeConfig.ogImage || DEFAULT_OG_IMAGE;
  const robots = routeConfig.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(title)}</title>`);
  html = replaceOrInsertMeta(html, 'name', 'description', description);
  html = replaceOrInsertMeta(html, 'name', 'robots', robots);
  if (canonical && !routeConfig.noindex) {
    html = replaceOrInsertCanonical(html, canonical);
    html = replaceOrInsertMeta(html, 'property', 'og:url', canonical);
  }
  html = replaceOrInsertMeta(html, 'property', 'og:type', ogType);
  html = replaceOrInsertMeta(html, 'property', 'og:site_name', SITE_NAME);
  html = replaceOrInsertMeta(html, 'property', 'og:title', title);
  html = replaceOrInsertMeta(html, 'property', 'og:description', description);
  html = replaceOrInsertMeta(html, 'property', 'og:image', ogImage);
  html = replaceOrInsertMeta(html, 'name', 'twitter:card', 'summary_large_image');
  html = replaceOrInsertMeta(html, 'name', 'twitter:title', title);
  html = replaceOrInsertMeta(html, 'name', 'twitter:description', description);
  html = replaceOrInsertMeta(html, 'name', 'twitter:image', ogImage);
  html = replaceJsonLd(html, routeConfig.jsonLd);

  return html;
}

if (!fs.existsSync(baseIndexPath)) {
  console.error(`[inject-route-meta] Missing ${baseIndexPath}. Run vite build first.`);
  process.exit(1);
}

const baseHtml = fs.readFileSync(baseIndexPath, 'utf8');
let generatedCount = 0;

for (const [route, config] of Object.entries(ROUTE_SEO_CONFIG)) {
  const html = applyRouteMeta(baseHtml, config);
  if (route === '/') {
    fs.writeFileSync(baseIndexPath, html, 'utf8');
    generatedCount += 1;
    continue;
  }
  const relPath = route.replace(/^\/+/, '');
  const targetDir = path.join(distDir, relPath);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
  generatedCount += 1;
}

console.log(`[inject-route-meta] Injected SEO metadata for ${generatedCount} routes in dist/.`);
