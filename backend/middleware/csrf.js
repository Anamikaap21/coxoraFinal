const { CSRF_COOKIE } = require('../utils/tokens');
const ApiError = require('../utils/apiError');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const verifyCsrf = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  // Only enforce CSRF when cookie-based auth is present and Authorization bearer isn't used
  const hasAuthHeader = req.headers.authorization && req.headers.authorization.startsWith('Bearer ');
  if (hasAuthHeader) return next();

  const hasAuthCookie =
    req.cookies &&
    (req.cookies.coxora_access_token ||
      req.cookies.coxora_admin_access_token ||
      req.cookies.coxora_refresh_token ||
      req.cookies.coxora_admin_refresh_token);

  if (!hasAuthCookie) return next();

  const cookieToken = req.cookies[CSRF_COOKIE];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(new ApiError(403, 'Invalid or missing CSRF token.'));
  }

  return next();
};

module.exports = verifyCsrf;
