import { env } from '../config/env';

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_TAG_REGEX = /<[^>]*>/g;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{7,20}$/;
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

export function isValidPhone(phone) {
  const clean = String(phone || '').trim();
  const digits = clean.replace(/\D/g, '');
  return PHONE_REGEX.test(clean) && digits.length >= 7 && digits.length <= 15;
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
