const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads');
const PRIVATE_DOCS_DIR = path.join(UPLOADS_ROOT, 'private-documents');
const PROPERTY_IMAGES_DIR = path.join(UPLOADS_ROOT, 'properties');
const BANNERS_DIR = path.join(UPLOADS_ROOT, 'banners');

const ensureUploadDirs = () => {
  [UPLOADS_ROOT, PRIVATE_DOCS_DIR, PROPERTY_IMAGES_DIR, BANNERS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
};

const ALLOWED_DOCUMENT_TYPES = {
  '.pdf': ['application/pdf'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
};

const ALLOWED_IMAGE_TYPES = {
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
  '.webp': ['image/webp'],
};

const generateSafeFilename = (originalName = '') => {
  const ext = path.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const random = crypto.randomBytes(20).toString('hex');
  return `${Date.now()}-${random}${ext}`;
};

const hasValidMagicBytes = (filePath, ext) => {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buffer, 0, 12, 0);
    if (bytesRead < 4) return false;

    const hex = buffer.toString('hex', 0, bytesRead).toUpperCase();
    switch (ext.toLowerCase()) {
      case '.pdf':
        return buffer.toString('ascii', 0, 5) === '%PDF-';
      case '.jpg':
      case '.jpeg':
        return hex.startsWith('FFD8FF');
      case '.png':
        return hex.startsWith('89504E470D0A1A0A');
      case '.webp':
        return (
          buffer.toString('ascii', 0, 4) === 'RIFF' &&
          buffer.toString('ascii', 8, 12) === 'WEBP'
        );
      default:
        return false;
    }
  } finally {
    fs.closeSync(fd);
  }
};

// Integration point for ClamAV / VirusTotal / cloud malware scanner
const scanFileForMalware = async (_filePath) => {
  return { clean: true, engine: 'stub-not-configured' };
};

const safeDeleteFile = (filePath) => {
  if (!filePath) return;
  try {
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(UPLOADS_ROOT)) return;
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch (_err) {
    // Ignore cleanup errors
  }
};

const resolvePrivateDocumentPath = (storedName) => {
  const base = path.basename(String(storedName || ''));
  if (!base || base !== storedName) return null;
  const fullPath = path.resolve(PRIVATE_DOCS_DIR, base);
  if (!fullPath.startsWith(PRIVATE_DOCS_DIR + path.sep)) return null;
  return fullPath;
};

const validateUploadedFile = async (file, allowedMap) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const allowedMimes = allowedMap[ext];
  if (!allowedMimes || !allowedMimes.includes(file.mimetype)) {
    safeDeleteFile(file.path);
    return { valid: false, reason: `Invalid file type (${ext || 'unknown'}).` };
  }
  if (!hasValidMagicBytes(file.path, ext)) {
    safeDeleteFile(file.path);
    return { valid: false, reason: 'File signature does not match its declared extension.' };
  }
  const scan = await scanFileForMalware(file.path);
  if (!scan.clean) {
    safeDeleteFile(file.path);
    return { valid: false, reason: 'File failed security scanning.' };
  }
  return { valid: true, ext };
};

module.exports = {
  UPLOADS_ROOT,
  PRIVATE_DOCS_DIR,
  PROPERTY_IMAGES_DIR,
  BANNERS_DIR,
  ensureUploadDirs,
  ALLOWED_DOCUMENT_TYPES,
  ALLOWED_IMAGE_TYPES,
  generateSafeFilename,
  hasValidMagicBytes,
  scanFileForMalware,
  safeDeleteFile,
  resolvePrivateDocumentPath,
  validateUploadedFile,
};
