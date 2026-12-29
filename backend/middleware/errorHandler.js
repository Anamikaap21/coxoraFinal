const mongoose = require('mongoose');
const multer = require('multer');
const env = require('../config/env');
const { sendError } = require('../utils/response');

const notFoundHandler = (req, res, _next) => {
  return sendError(res, 404, `API endpoint not found: ${req.method} ${req.originalUrl}`);
};

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || [];

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds the maximum allowed size.';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Too many files uploaded.';
    } else {
      message = `File upload error: ${err.message}`;
    }
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed.';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `A record with this ${field} already exists.`;
  }

  if (statusCode >= 500 && env.IS_PROD) {
    message = 'An unexpected server error occurred.';
  }

  if (statusCode >= 500) {
    console.error('[ERROR]', err.message);
  }

  return sendError(res, statusCode, message, errors);
};

module.exports = { notFoundHandler, errorHandler };
