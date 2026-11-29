export const OFFICIAL_CONTACT = {
  phone: '8448030449',
  email: 'lakshyahrsolutions.in@gmail.com',
  instagram: 'https://www.instagram.com/lakshyacorporatehub/',
  linkedin:
    'https://www.linkedin.com/posts/lakshya-corporate-hub_hiring-freelancers-webdeveloper-activity-7531439310412234752-DSjq',
};

/**
 * Four Founding Partner profile slots.
 * Replace placeholder fields below or update via Admin CMS when partner details & photos are ready.
 */
export const FOUNDING_PARTNERS_PLACEHOLDERS = [
  {
    id: 'partner-1',
    slotLabel: '01',
    name: '',
    designation: '',
    photoUrl: null,
  },
  {
    id: 'partner-2',
    slotLabel: '02',
    name: '',
    designation: '',
    photoUrl: null,
  },
  {
    id: 'partner-3',
    slotLabel: '03',
    name: '',
    designation: '',
    photoUrl: null,
  },
  {
    id: 'partner-4',
    slotLabel: '04',
    name: '',
    designation: '',
    photoUrl: null,
  },
];

export function resolveFoundingPartners(cmsPartners) {
  const list = Array.isArray(cmsPartners) ? cmsPartners : [];
  return FOUNDING_PARTNERS_PLACEHOLDERS.map((slot, index) => {
    const match = list.find((item) => item?.id === slot.id) || list[index];
    if (!match) return slot;
    return {
      ...slot,
      name: typeof match.name === 'string' ? match.name.trim() : '',
      designation: typeof match.designation === 'string' ? match.designation.trim() : '',
      photoUrl: match.photoUrl || match.photo?.url || null,
    };
  });
}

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
