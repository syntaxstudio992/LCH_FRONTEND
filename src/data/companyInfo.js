export const OFFICIAL_CONTACT = {
  phone: '8448030449',
  email: 'lakshyahrsolutions.in@gmail.com',
  instagram: 'https://www.instagram.com/lakshyacorporatehub/',
  linkedin:
    'https://www.linkedin.com/posts/lakshya-corporate-hub_hiring-freelancers-webdeveloper-activity-7531439310412234752-DSjq',
};

export function stripProfileYear(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/\s*\|\s*2026\b/gi, '')
    .replace(/\b2026\s*[•|]\s*/gi, '')
    .replace(/\(\s*2026\s*\)/gi, '')
    .replace(/\s*[•|—-]\s*(?:Greater\s+Noida(?:\s*\/\s*Noida)?|Noida(?:\s*\/\s*Greater\s+Noida)?)(?:\s*,\s*Uttar\s+Pradesh)?\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
