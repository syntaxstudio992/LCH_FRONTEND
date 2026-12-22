import { env } from '../config/env';

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_TAG_REGEX = /<\/?[a-zA-Z!/?][^>]*>/g;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_CHARS_REGEX = /^\+?[0-9\s\-()]+$/;
const INDIA_LOCAL_MOBILE_REGEX = /^[6-9]\d{9}$/;
const INDIA_E164_REGEX = /^\+91[6-9]\d{9}$/;
const US_CA_E164_REGEX = /^\+1[2-9]\d{2}[2-9]\d{6}$/;
const INTL_E164_REGEX = /^\+[2-9]\d{7,13}$/;
const REPEATED_DIGIT_REGEX = /^(\d)\1+$/;
const STRONG_PW_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{10,128}$/;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

export const DOC_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
export const DOC_EXTENSIONS = ['.pdf', '.docx'];

export function sanitizeText(value, maxLength = 2000) {
  if (value == null) return '';
  return String(value)
    .replace(CONTROL_CHARS_REGEX, '')
    .replace(HTML_TAG_REGEX, '')
    .trim()
    .slice(0, maxLength);
}

export function isValidEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  return clean.length <= 180 && EMAIL_REGEX.test(clean);
}

export function sanitizePhoneInput(value) {
  const raw = String(value || '');
  const hasLeadingPlus = raw.trimStart().startsWith('+');
  let cleaned = raw.replace(/[^0-9\s\-()]/g, '');
  if (hasLeadingPlus) {
    cleaned = `+${cleaned}`;
  }

  const digitsOnly = cleaned.replace(/\D/g, '');
  const maxDigits = hasLeadingPlus
    ? digitsOnly.startsWith('91')
      ? 12
      : 14
    : 10;

  if (digitsOnly.length <= maxDigits) {
    return cleaned.slice(0, 20);
  }

  let kept = 0;
  let result = '';
  for (const ch of cleaned) {
    if (/\d/.test(ch)) {
      if (kept >= maxDigits) continue;
      kept += 1;
    }
    result += ch;
  }
  return result.slice(0, 20);
}

export function validatePhoneNumber(phone, { required = true } = {}) {
  const clean = String(phone || '').trim();
  if (!clean) {
    return required
      ? { valid: false, normalized: '', error: 'Phone number is required.' }
      : { valid: true, normalized: '', error: null };
  }

  if (!PHONE_ALLOWED_CHARS_REGEX.test(clean)) {
    return {
      valid: false,
      normalized: '',
      error: 'Use digits only, or an optional +country code (no letters or special symbols).',
    };
  }

  const digits = clean.replace(/\D/g, '');
  if (clean.startsWith('+')) {
    const e164 = `+${digits}`;
    if (e164.startsWith('+91')) {
      const subscriber = digits.slice(2);
      if (REPEATED_DIGIT_REGEX.test(subscriber) || !INDIA_E164_REGEX.test(e164)) {
        return {
          valid: false,
          normalized: '',
          error: 'With +91, enter exactly 10 mobile digits starting with 6–9 (e.g. +91 9876543210).',
        };
      }
      return { valid: true, normalized: e164, error: null };
    }

    if (e164.startsWith('+1')) {
      const subscriber = digits.slice(1);
      if (REPEATED_DIGIT_REGEX.test(subscriber) || !US_CA_E164_REGEX.test(e164)) {
        return {
          valid: false,
          normalized: '',
          error: 'Enter a valid +1 country number (10 subscriber digits, e.g. +1 4155550199).',
        };
      }
      return { valid: true, normalized: e164, error: null };
    }

    if (REPEATED_DIGIT_REGEX.test(digits) || !INTL_E164_REGEX.test(e164)) {
      return {
        valid: false,
        normalized: '',
        error: 'Enter a valid international E.164 phone number (+country code + 7–13 digits).',
      };
    }
    return { valid: true, normalized: e164, error: null };
  }

  if (digits.length !== 10) {
    return {
      valid: false,
      normalized: '',
      error: 'Enter an exact 10-digit mobile number (e.g. 9876543210) or prefix with +country code.',
    };
  }

  if (!INDIA_LOCAL_MOBILE_REGEX.test(digits) || REPEATED_DIGIT_REGEX.test(digits)) {
    return {
      valid: false,
      normalized: '',
      error: 'Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.',
    };
  }

  return { valid: true, normalized: digits, error: null };
}

export function isValidPhone(phone) {
  return validatePhoneNumber(phone, { required: true }).valid;
}

export function isStrongPassword(password) {
  return STRONG_PW_REGEX.test(String(password || ''));
}

export function isSafeHttpUrl(url) {
  if (!url) return true;
  try {
    const parsed = new URL(String(url).trim());
    if (env.isProd) return parsed.protocol === 'https:';
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isRenderableMedia(asset) {
  if (!asset) return false;
  const url = typeof asset === 'string' ? asset : asset.url;
  if (!url || !isSafeHttpUrl(url)) return false;
  if (typeof asset === 'object' && asset.sizeBytes != null && Number(asset.sizeBytes) < 256) {
    return false;
  }
  return true;
}

export function isSafeDownloadUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(String(url), window.location.origin);
    if (parsed.origin === window.location.origin) return true;
    if (parsed.protocol !== 'https:') return false;
    return env.allowedImageKitHosts.some(
      (host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`)
    );
  } catch {
    return false;
  }
}

export function sanitizeInternalPath(path, fallback = '/app') {
  if (typeof path !== 'string') return fallback;
  const trimmed = path.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
}

function hasMagicSignature(bytes, kind) {
  if (!bytes || bytes.length < 4) return false;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isGif =
    bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38;
  const isWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  const isPdf =
    bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  const isZipDocx =
    bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05);

  if (kind === 'image') return isJpeg || isPng || isGif || isWebp;
  if (kind === 'document') return isPdf || isZipDocx;
  return isJpeg || isPng || isGif || isWebp || isPdf || isZipDocx;
}

export async function validateUploadFile(file, kind = 'image') {
  if (!file) return { valid: false, error: 'No file selected.' };

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return { valid: false, error: 'File must be between 1 byte and 5 MB.' };
  }

  const name = String(file.name || '').toLowerCase();
  const allowedExts =
    kind === 'image'
      ? IMAGE_EXTENSIONS
      : kind === 'document'
        ? DOC_EXTENSIONS
        : [...IMAGE_EXTENSIONS, ...DOC_EXTENSIONS];
  const allowedMimes =
    kind === 'image'
      ? IMAGE_MIME_TYPES
      : kind === 'document'
        ? DOC_MIME_TYPES
        : [...IMAGE_MIME_TYPES, ...DOC_MIME_TYPES];

  const hasValidExt = allowedExts.some((ext) => name.endsWith(ext));
  if (!hasValidExt) {
    return { valid: false, error: `Allowed file types: ${allowedExts.join(', ')}` };
  }

  if (file.type && !allowedMimes.includes(file.type)) {
    return { valid: false, error: 'Unsupported file MIME type.' };
  }

  try {
    const header = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(header);
    if (!hasMagicSignature(bytes, kind)) {
      return { valid: false, error: 'File content does not match a permitted format.' };
    }
  } catch {
    return { valid: false, error: 'Unable to inspect file header.' };
  }

  return { valid: true, error: null };
}
