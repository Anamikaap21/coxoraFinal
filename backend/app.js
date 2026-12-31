const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const env = require('./config/env');
const { sanitizeValue, sanitizeObjectStrings } = require('./utils/sanitize');
const { PROPERTY_IMAGES_DIR, BANNERS_DIR, ensureUploadDirs } = require('./utils/fileSecurity');
const { globalLimiter } = require('./middleware/rateLimit');
const verifyCsrf = require('./middleware/csrf');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const { enquiryRouter, siteVisitRouter, favouriteRouter } = require('./routes/engagementRoutes');
const contentRoutes = require('./routes/contentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const sitemapController = require('./controllers/sitemapController');

ensureUploadDirs();

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = env.CLIENT_URL.split(',').map((s) => s.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (!env.IS_PROD && /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  })
);

app.use(globalLimiter);
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Sanitize against MongoDB operator injection & basic XSS scripts
app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObjectStrings(sanitizeValue(req.body));
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  next();
});

app.use('/api', verifyCsrf);

// Only serve non-sensitive public uploads.
// private-documents/ is NEVER served statically.
app.use('/uploads/properties', express.static(PROPERTY_IMAGES_DIR, { dotfiles: 'deny', index: false }));
app.use('/uploads/banners', express.static(BANNERS_DIR, { dotfiles: 'deny', index: false }));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Coxora Estate API',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/sitemap.xml', sitemapController);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/enquiries', enquiryRouter);
app.use('/api/site-visits', siteVisitRouter);
app.use('/api/favourites', favouriteRouter);
app.use('/api/content', contentRoutes);
app.use('/api/admin', adminRoutes);

// Explicitly block any accidental attempts to access private documents via static path
app.use('/uploads/private-documents', (_req, res) => {
  res.status(403).json({ success: false, message: 'Direct access to private documents is forbidden.' });
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
