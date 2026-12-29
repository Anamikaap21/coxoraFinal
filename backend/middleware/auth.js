const User = require('../models/User');
const RefreshSession = require('../models/RefreshSession');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  PUBLIC_ACCESS_COOKIE,
  ADMIN_ACCESS_COOKIE,
  verifyAccessToken,
  clearAuthCookies,
} = require('../utils/tokens');

const ADMIN_INACTIVITY_MS = 15 * 60 * 1000; // 15 minutes server-enforced inactivity timeout

const extractToken = (req, scope) => {
  const cookieName = scope === 'admin' ? ADMIN_ACCESS_COOKIE : PUBLIC_ACCESS_COOKIE;
  if (req.cookies && req.cookies[cookieName]) {
    return req.cookies[cookieName];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const authenticatePublic = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req, 'public');
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token, 'public');
  } catch (_err) {
    throw new ApiError(401, 'Session expired or invalid. Please log in again.');
  }

  if (decoded.scope !== 'public') {
    throw new ApiError(403, 'Invalid session scope.');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, 'User account not found.');
  }
  if (user.accountStatus === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended. Please contact support.');
  }

  req.user = user;
  req.authScope = 'public';
  next();
});

const optionalPublicAuth = async (req, _res, next) => {
  try {
    const token = extractToken(req, 'public');
    if (!token) return next();
    const decoded = verifyAccessToken(token, 'public');
    if (decoded.scope !== 'public') return next();
    const user = await User.findById(decoded.sub);
    if (user && user.accountStatus === 'active') {
      req.user = user;
    }
  } catch (_err) {
    // Optional auth fails silently
  }
  next();
};

const authenticateAdmin = asyncHandler(async (req, res, next) => {
  // Prevent browsers from caching protected admin responses (Back-button protection)
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const token = extractToken(req, 'admin');
  if (!token) {
    throw new ApiError(401, 'Administrator authentication required.');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token, 'admin');
  } catch (_err) {
    clearAuthCookies(res, 'admin');
    throw new ApiError(401, 'Your admin session has expired. Please log in again.');
  }

  if (decoded.scope !== 'admin' || decoded.role !== 'admin') {
    throw new ApiError(403, 'Administrator privileges required.');
  }

  if (!decoded.sid) {
    clearAuthCookies(res, 'admin');
    throw new ApiError(401, 'Invalid admin session. Please log in again.');
  }

  const session = await RefreshSession.findById(decoded.sid);
  if (!session || session.isRevoked || session.scope !== 'admin' || String(session.user) !== String(decoded.sub)) {
    clearAuthCookies(res, 'admin');
    throw new ApiError(401, 'Your admin session has been revoked. Please log in again.');
  }

  if (session.expiresAt && session.expiresAt.getTime() < Date.now()) {
    session.isRevoked = true;
    await session.save();
    clearAuthCookies(res, 'admin');
    throw new ApiError(401, 'Your admin session has expired. Please log in again.');
  }

  const lastActive = session.lastActivityAt ? session.lastActivityAt.getTime() : session.createdAt.getTime();
  if (Date.now() - lastActive > ADMIN_INACTIVITY_MS) {
    session.isRevoked = true;
    await session.save();
    clearAuthCookies(res, 'admin');
    throw new ApiError(401, 'Your admin session has expired. Please log in again.');
  }

  const admin = await User.findById(decoded.sub);
  if (!admin || admin.role !== 'admin') {
    throw new ApiError(403, 'Administrator access denied.');
  }
  if (admin.accountStatus === 'suspended') {
    session.isRevoked = true;
    await session.save();
    clearAuthCookies(res, 'admin');
    throw new ApiError(403, 'Administrator account is suspended.');
  }

  // Only refresh inactivity timestamp on real user-initiated requests (not background polling)
  if (req.headers['x-background-poll'] !== 'true') {
    session.lastActivityAt = new Date();
    await session.save();
  }

  req.admin = admin;
  req.adminSession = session;
  req.user = admin;
  req.authScope = 'admin';
  next();
});

const requireVerifiedOwner = (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (req.user.accountStatus === 'suspended') {
    return next(new ApiError(403, 'Your account is suspended and cannot submit or edit properties.'));
  }
  if (req.user.role === 'admin') {
    return next();
  }
  if (req.user.role !== 'owner') {
    return next(
      new ApiError(
        403,
        'Only verified property owners can submit listings. Please apply for owner verification first.'
      )
    );
  }
  if (req.user.verificationStatus !== 'Approved') {
    return next(
      new ApiError(
        403,
        `Your owner verification status is "${req.user.verificationStatus}". Only approved property owners can submit or edit properties.`
      )
    );
  }
  return next();
};

const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }
  next();
};

module.exports = {
  authenticatePublic,
  optionalPublicAuth,
  authenticateAdmin,
  requireVerifiedOwner,
  requireRole,
};
