const rateLimit = require('express-rate-limit');
const { sendError } = require('../utils/response');

const makeLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => sendError(res, 429, message),
  });

const globalLimiter = makeLimiter(
  15 * 60 * 1000,
  500,
  'Too many requests from this IP. Please try again later.'
);

const authLimiter = makeLimiter(
  15 * 60 * 1000,
  40,
  'Too many authentication attempts. Please wait a few minutes and try again.'
);

const enquiryLimiter = makeLimiter(
  15 * 60 * 1000,
  25,
  'Too many enquiries submitted. Please wait before submitting again.'
);

module.exports = { globalLimiter, authLimiter, enquiryLimiter };
