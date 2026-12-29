const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../config/env');

const PUBLIC_ACCESS_COOKIE = 'coxora_access_token';
const PUBLIC_REFRESH_COOKIE = 'coxora_refresh_token';
const ADMIN_ACCESS_COOKIE = 'coxora_admin_access_token';
const ADMIN_REFRESH_COOKIE = 'coxora_admin_refresh_token';
const CSRF_COOKIE = 'coxora_csrf_token';

const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

const generateCsrfToken = () => crypto.randomBytes(24).toString('hex');

const signAccessToken = (user, scope = 'public', sessionId = null) => {
  const secret = scope === 'admin' ? env.JWT_ADMIN_SECRET : env.JWT_SECRET;
  const expiresIn = scope === 'admin' ? '15m' : '30m';
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      scope,
      ...(sessionId ? { sid: sessionId } : {}),
    },
    secret,
    { expiresIn, issuer: 'coxora-estate', audience: `coxora-${scope}` }
  );
};

const signRefreshToken = (user, sessionId, scope = 'public') => {
  const secret = scope === 'admin' ? env.JWT_ADMIN_REFRESH_SECRET : env.JWT_REFRESH_SECRET;
  const expiresIn = scope === 'admin' ? '2h' : '7d';
  return jwt.sign(
    {
      sub: user._id.toString(),
      sid: sessionId,
      scope,
    },
    secret,
    { expiresIn, issuer: 'coxora-estate', audience: `coxora-${scope}-refresh` }
  );
};

const verifyAccessToken = (token, scope = 'public') => {
  const secret = scope === 'admin' ? env.JWT_ADMIN_SECRET : env.JWT_SECRET;
  return jwt.verify(token, secret, {
    issuer: 'coxora-estate',
    audience: `coxora-${scope}`,
  });
};

const verifyRefreshToken = (token, scope = 'public') => {
  const secret = scope === 'admin' ? env.JWT_ADMIN_REFRESH_SECRET : env.JWT_REFRESH_SECRET;
  return jwt.verify(token, secret, {
    issuer: 'coxora-estate',
    audience: `coxora-${scope}-refresh`,
  });
};

const cookieBaseOptions = (httpOnly = true, maxAgeMs) => ({
  httpOnly,
  secure: env.IS_PROD,
  sameSite: 'lax',
  path: '/',
  ...(maxAgeMs ? { maxAge: maxAgeMs } : {}),
});

const setAuthCookies = (res, accessToken, refreshToken, scope = 'public') => {
  const csrfToken = generateCsrfToken();
  if (scope === 'admin') {
    res.cookie(ADMIN_ACCESS_COOKIE, accessToken, cookieBaseOptions(true, 15 * 60 * 1000));
    res.cookie(ADMIN_REFRESH_COOKIE, refreshToken, cookieBaseOptions(true, 2 * 60 * 60 * 1000));
  } else {
    res.cookie(PUBLIC_ACCESS_COOKIE, accessToken, cookieBaseOptions(true, 30 * 60 * 1000));
    res.cookie(PUBLIC_REFRESH_COOKIE, refreshToken, cookieBaseOptions(true, 7 * 24 * 60 * 60 * 1000));
  }
  res.cookie(CSRF_COOKIE, csrfToken, cookieBaseOptions(false, 7 * 24 * 60 * 60 * 1000));
  return csrfToken;
};

const clearAuthCookies = (res, scope = 'public') => {
  if (scope === 'admin') {
    res.clearCookie(ADMIN_ACCESS_COOKIE, { path: '/' });
    res.clearCookie(ADMIN_REFRESH_COOKIE, { path: '/' });
  } else {
    res.clearCookie(PUBLIC_ACCESS_COOKIE, { path: '/' });
    res.clearCookie(PUBLIC_REFRESH_COOKIE, { path: '/' });
  }
};

module.exports = {
  PUBLIC_ACCESS_COOKIE,
  PUBLIC_REFRESH_COOKIE,
  ADMIN_ACCESS_COOKIE,
  ADMIN_REFRESH_COOKIE,
  CSRF_COOKIE,
  hashToken,
  generateCsrfToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
};
