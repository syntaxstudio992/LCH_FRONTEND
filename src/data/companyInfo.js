export const OFFICIAL_SOCIAL_CHANNELS = [
  {
    platform: 'instagram',
    label: 'Instagram',
    handle: '@lakshyacorporatehub',
    url: 'https://www.instagram.com/lakshyacorporatehub/',
    contentReference: 'Company highlights, culture & visual updates',
    enabled: true,
    displayOrder: 0,
  },
  {
    platform: 'facebook',
    label: 'Facebook',
    handle: 'Lakshya Corporate Hub',
    url: 'https://www.facebook.com/people/Lakshya-Corporate-Hub/61596838243703/',
    contentReference: 'Community announcements & business solutions updates',
    enabled: true,
    displayOrder: 1,
  },
  {
    platform: 'linkedin',
    label: 'LinkedIn',
    handle: 'Lakshya Corporate Hub',
    url: 'https://www.linkedin.com/company/lakshya-corporate-hub/',
    contentReference: 'Official company page, corporate hiring & thought leadership',
    enabled: true,
    displayOrder: 2,
  },
  {
    platform: 'x',
    label: 'X',
    handle: '@LakshyaCorp',
    url: 'https://x.com/LakshyaCorp',
    contentReference: 'Real-time updates, industry insights & announcements',
    enabled: true,
    displayOrder: 3,
  },
  {
    platform: 'youtube',
    label: 'YouTube',
    handle: '@lakshyacorporatehub',
    url: 'https://youtube.com/@lakshyacorporatehub',
    contentReference: 'Product walkthroughs, capability briefs & video updates',
    enabled: true,
    displayOrder: 4,
  },
  {
    platform: 'whatsapp',
    label: 'WhatsApp',
    handle: '+91 8448030449',
    url: 'https://wa.me/918448030449?text=Hello%20Lakshya%20Corporate%20Hub%2C%20I%20would%20like%20to%20inquire%20about%20your%20services.',
    contentReference: 'Direct WhatsApp business desk for quick inquiries',
    enabled: true,
    displayOrder: 5,
  },
];

export const OFFICIAL_CONTACT = {
  phone: '8448030449',
  email: 'lakshyacorporatehub@gmail.com',
  whatsapp: 'https://wa.me/918448030449?text=Hello%20Lakshya%20Corporate%20Hub%2C%20I%20would%20like%20to%20inquire%20about%20your%20services.',
  instagram: 'https://www.instagram.com/lakshyacorporatehub/',
  facebook: 'https://www.facebook.com/people/Lakshya-Corporate-Hub/61596838243703/',
  linkedin: 'https://www.linkedin.com/company/lakshya-corporate-hub/',
  x: 'https://x.com/LakshyaCorp',
  youtube: 'https://youtube.com/@lakshyacorporatehub',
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
