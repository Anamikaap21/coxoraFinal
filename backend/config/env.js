const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const toNumber = (val, fallback) => {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const env = {
  PORT: toNumber(process.env.PORT, 5000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PROD: process.env.NODE_ENV === 'production',
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/coxora_estate',
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_ADMIN_SECRET: process.env.JWT_ADMIN_SECRET,
  JWT_ADMIN_REFRESH_SECRET: process.env.JWT_ADMIN_REFRESH_SECRET,
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: toNumber(process.env.SMTP_PORT, 587),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  ADMIN_NOTIFICATION_EMAIL: process.env.ADMIN_NOTIFICATION_EMAIL || '',
  MAX_DOCUMENT_SIZE_MB: toNumber(process.env.MAX_DOCUMENT_SIZE_MB, 10),
  MAX_PROPERTY_IMAGE_SIZE_MB: toNumber(process.env.MAX_PROPERTY_IMAGE_SIZE_MB, 5),
};

const requiredSecrets = [
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'JWT_ADMIN_SECRET',
  'JWT_ADMIN_REFRESH_SECRET',
];

for (const key of requiredSecrets) {
  if (!env[key]) {
    if (env.IS_PROD) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    const crypto = require('crypto');
    env[key] = crypto.randomBytes(48).toString('hex');
  }
}

module.exports = env;
