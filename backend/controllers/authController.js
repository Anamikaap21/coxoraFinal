const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const OwnerVerification = require('../models/OwnerVerification');
const RefreshSession = require('../models/RefreshSession');
const Settings = require('../models/Settings');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const {
  ALLOWED_DOCUMENT_TYPES,
  validateUploadedFile,
  safeDeleteFile,
} = require('../utils/fileSecurity');
const {
  PUBLIC_ACCESS_COOKIE,
  ADMIN_ACCESS_COOKIE,
  PUBLIC_REFRESH_COOKIE,
  ADMIN_REFRESH_COOKIE,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} = require('../utils/tokens');
const { notifyUser, notifyAdmins } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');

const cleanupFiles = (filesObj = {}) => {
  Object.values(filesObj).forEach((arr) => {
    if (Array.isArray(arr)) {
      arr.forEach((f) => safeDeleteFile(f.path));
    }
  });
};

const issueSession = async (req, res, user, scope = 'public') => {
  const expiresAt =
    scope === 'admin'
      ? new Date(Date.now() + 2 * 60 * 60 * 1000)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const session = await RefreshSession.create({
    user: user._id,
    scope,
    tokenHash: 'pending',
    lastActivityAt: new Date(),
    expiresAt,
    userAgent: req.headers['user-agent'] || '',
    ipAddress: req.ip || '',
  });

  const accessToken = signAccessToken(user, scope, session._id.toString());
  const refreshToken = signRefreshToken(user, session._id.toString(), scope);
  session.tokenHash = hashToken(refreshToken);
  await session.save();

  const csrfToken = setAuthCookies(res, accessToken, refreshToken, scope);
  return { accessToken, csrfToken };
};

const registerCustomer = asyncHandler(async (req, res) => {
  const { fullName, email, mobile, password } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const verificationToken = crypto.randomBytes(32).toString('hex');

  const user = await User.create({
    fullName,
    email: email.toLowerCase(),
    mobile,
    passwordHash,
    role: 'customer',
    verificationStatus: 'Not Applicable',
    emailVerified: false,
    emailVerificationTokenHash: hashToken(verificationToken),
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  await notifyUser({
    recipient: user._id,
    recipientEmail: user.email,
    title: 'Welcome to Coxora Estate',
    message:
      'Your customer account has been created successfully. You can now save properties, send enquiries, and schedule site visits.',
    type: 'registration',
    link: '/properties',
    sendMail: true,
  });

  await issueSession(req, res, user, 'public');

  return sendSuccess(res, 201, 'Registration completed successfully.', {
    user: user.toSafeJSON(),
    emailVerificationHint:
      process.env.NODE_ENV !== 'production' ? verificationToken : undefined,
  });
});

const registerOwner = asyncHandler(async (req, res) => {
  const files = req.files || {};
  try {
    const settings = await Settings.findOne({ key: 'platform_settings' });
    if (settings && settings.allowOwnerRegistration === false) {
      cleanupFiles(files);
      throw new ApiError(403, 'Property owner registration is temporarily disabled.');
    }

    const {
      fullName,
      email,
      mobile,
      password,
      street,
      city,
      state,
      pinCode,
      ownerType,
      identityDocumentType,
      verificationConsent,
    } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      cleanupFiles(files);
      throw new ApiError(409, 'An account with this email address already exists.');
    }

    const identityFile = files.identityDocument?.[0];
    const addressFile = files.addressProof?.[0];
    const businessFile = files.businessDocument?.[0];
    const supportingFiles = files.supportingDocuments || [];

    if (!identityFile || !addressFile) {
      cleanupFiles(files);
      throw new ApiError(
        400,
        'Both mandatory Identity Document and Address Proof are required for property owner registration.'
      );
    }

    if ((ownerType === 'Builder' || ownerType === 'Agent') && !businessFile) {
      cleanupFiles(files);
      throw new ApiError(
        400,
        'Business Registration or Agent Registration document is required for Builders and Agents.'
      );
    }

    const allUploaded = [identityFile, addressFile, ...(businessFile ? [businessFile] : []), ...supportingFiles];
    for (const file of allUploaded) {
      const check = await validateUploadedFile(file, ALLOWED_DOCUMENT_TYPES);
      if (!check.valid) {
        cleanupFiles(files);
        throw new ApiError(400, check.reason);
      }
    }

    const documents = [
      {
        docCategory: 'identity',
        documentType: identityDocumentType,
        originalName: identityFile.originalname,
        storedName: identityFile.filename,
        mimeType: identityFile.mimetype,
        sizeBytes: identityFile.size,
      },
      {
        docCategory: 'address',
        documentType: 'Address Proof',
        originalName: addressFile.originalname,
        storedName: addressFile.filename,
        mimeType: addressFile.mimetype,
        sizeBytes: addressFile.size,
      },
    ];

    if (businessFile) {
      documents.push({
        docCategory: 'business',
        documentType: ownerType === 'Builder' ? 'Business Registration' : 'Agent Registration',
        originalName: businessFile.originalname,
        storedName: businessFile.filename,
        mimeType: businessFile.mimetype,
        sizeBytes: businessFile.size,
      });
    }

    supportingFiles.forEach((f) => {
      documents.push({
        docCategory: 'supporting',
        documentType: 'Supporting Document',
        originalName: f.originalname,
        storedName: f.filename,
        mimeType: f.mimetype,
        sizeBytes: f.size,
      });
    });

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      mobile,
      passwordHash,
      role: 'owner',
      ownerType,
      address: { street, city, state, pinCode },
      verificationStatus: 'Pending',
      emailVerified: false,
    });

    await OwnerVerification.create({
      user: user._id,
      ownerType,
      identityDocumentType,
      address: { street, city, state, pinCode },
      documents,
      verificationConsent: verificationConsent === true || verificationConsent === 'true',
      status: 'Pending',
      history: [
        {
          action: 'Submitted',
          reason: 'Initial owner registration documents uploaded.',
          admin: null,
          timestamp: new Date(),
        },
      ],
    });

    await notifyUser({
      recipient: user._id,
      recipientEmail: user.email,
      title: 'Owner Verification Submitted',
      message:
        'Thank you for registering as a property owner. Your documents are pending administrative review. You will be notified once verified.',
      type: 'owner_verification',
      link: '/verification-status',
      sendMail: true,
    });

    await notifyAdmins({
      title: 'New Property Owner Verification Request',
      message: `${user.fullName} (${ownerType}) registered and submitted verification documents.`,
      type: 'owner_verification',
      link: '/admin/owner-verifications',
    });

    await issueSession(req, res, user, 'public');

    return sendSuccess(
      res,
      201,
      'Property owner registration submitted. Your account is pending admin verification.',
      { user: user.toSafeJSON() }
    );
  } catch (err) {
    cleanupFiles(files);
    throw err;
  }
});

const loginPublic = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  // Admins must sign in via the dedicated admin login portal
  if (user.role === 'admin') {
    throw new ApiError(403, 'Administrators must sign in through the dedicated Admin Portal.');
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.accountStatus === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended. Please contact Coxora Estate support.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  await issueSession(req, res, user, 'public');

  return sendSuccess(res, 200, 'Logged in successfully.', {
    user: user.toSafeJSON(),
  });
});

const loginAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user || user.role !== 'admin') {
    throw new ApiError(401, 'Invalid administrator credentials.');
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    throw new ApiError(401, 'Invalid administrator credentials.');
  }

  if (user.accountStatus === 'suspended') {
    throw new ApiError(403, 'This administrator account is suspended.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  await issueSession(req, res, user, 'admin');
  await logAudit({
    req,
    actor: user,
    action: 'ADMIN_LOGIN',
    targetModel: 'User',
    targetId: user._id,
  });

  return sendSuccess(res, 200, 'Admin authentication successful.', {
    admin: user.toSafeJSON(),
  });
});

const refreshSession = async (req, res, scope = 'public') => {
  const cookieName = scope === 'admin' ? ADMIN_REFRESH_COOKIE : PUBLIC_REFRESH_COOKIE;
  const rawToken = req.cookies?.[cookieName] || req.body?.refreshToken;
  if (!rawToken) {
    throw new ApiError(401, 'Refresh token missing.');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawToken, scope);
  } catch (_err) {
    clearAuthCookies(res, scope);
    throw new ApiError(401, 'Session expired. Please log in again.');
  }

  if (decoded.scope !== scope) {
    throw new ApiError(403, 'Invalid refresh token scope.');
  }

  const session = await RefreshSession.findById(decoded.sid);
  if (!session || session.isRevoked || session.tokenHash !== hashToken(rawToken)) {
    clearAuthCookies(res, scope);
    throw new ApiError(401, 'Session revoked or invalid.');
  }

  // Enforce 15-minute server-side inactivity timeout for admin refresh tokens
  if (scope === 'admin') {
    const lastActive = session.lastActivityAt
      ? session.lastActivityAt.getTime()
      : session.createdAt.getTime();
    if (Date.now() - lastActive > 15 * 60 * 1000) {
      session.isRevoked = true;
      await session.save();
      clearAuthCookies(res, scope);
      throw new ApiError(401, 'Your admin session has expired. Please log in again.');
    }
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.accountStatus === 'suspended') {
    session.isRevoked = true;
    await session.save();
    clearAuthCookies(res, scope);
    throw new ApiError(403, 'Account unavailable or suspended.');
  }
  if (scope === 'admin' && user.role !== 'admin') {
    session.isRevoked = true;
    await session.save();
    clearAuthCookies(res, scope);
    throw new ApiError(403, 'Administrator access denied.');
  }

  // Rotate refresh token (preserving lastActivityAt unless not a background poll)
  const newAccessToken = signAccessToken(user, scope, session._id.toString());
  const newRefreshToken = signRefreshToken(user, session._id.toString(), scope);
  session.tokenHash = hashToken(newRefreshToken);
  if (req.headers['x-background-poll'] !== 'true') {
    session.lastActivityAt = new Date();
  }
  await session.save();

  setAuthCookies(res, newAccessToken, newRefreshToken, scope);

  return sendSuccess(res, 200, 'Session refreshed.', {
    [scope === 'admin' ? 'admin' : 'user']: user.toSafeJSON(),
  });
};

const refreshPublic = asyncHandler((req, res) => refreshSession(req, res, 'public'));
const refreshAdmin = asyncHandler((req, res) => refreshSession(req, res, 'admin'));

const logoutSession = async (req, res, scope = 'public') => {
  const refreshCookieName = scope === 'admin' ? ADMIN_REFRESH_COOKIE : PUBLIC_REFRESH_COOKIE;
  const accessCookieName = scope === 'admin' ? ADMIN_ACCESS_COOKIE : PUBLIC_ACCESS_COOKIE;
  const rawRefresh = req.cookies?.[refreshCookieName];
  const rawAccess = req.cookies?.[accessCookieName];

  const sessionIds = new Set();
  if (rawRefresh) {
    try {
      const decoded = verifyRefreshToken(rawRefresh, scope);
      if (decoded.sid) sessionIds.add(decoded.sid);
    } catch (_err) {
      // ignore invalid token
    }
  }
  if (rawAccess) {
    try {
      const decoded = verifyAccessToken(rawAccess, scope);
      if (decoded.sid) sessionIds.add(decoded.sid);
    } catch (_err) {
      // ignore invalid token
    }
  }

  for (const sid of sessionIds) {
    await RefreshSession.findByIdAndUpdate(sid, { isRevoked: true });
  }

  clearAuthCookies(res, scope);
  return sendSuccess(res, 200, 'Logged out successfully.');
};

const logoutPublic = asyncHandler((req, res) => logoutSession(req, res, 'public'));
const logoutAdmin = asyncHandler((req, res) => logoutSession(req, res, 'admin'));

const getMePublic = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'User profile retrieved.', { user: req.user.toSafeJSON() });
});

const getMeAdmin = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Admin profile retrieved.', { admin: req.admin.toSafeJSON() });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw new ApiError(400, 'Email is required.');
  const user = await User.findOne({ email: String(email).toLowerCase() });
  let resetHint;
  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetTokenHash = hashToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    if (process.env.NODE_ENV !== 'production') {
      resetHint = rawToken;
    }

    await notifyUser({
      recipient: user._id,
      recipientEmail: user.email,
      title: 'Password Reset Request',
      message: `Use this password reset token within 30 minutes: ${rawToken}`,
      type: 'account',
      sendMail: true,
    });
  }

  return sendSuccess(
    res,
    200,
    'If an account exists with this email, password reset instructions have been sent.',
    resetHint ? { resetTokenDev: resetHint } : null
  );
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) {
    throw new ApiError(400, 'Reset token and new password are required.');
  }

  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires');

  if (!user) {
    throw new ApiError(400, 'Reset token is invalid or has expired.');
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.passwordResetTokenHash = null;
  user.passwordResetExpires = null;
  await user.save();

  await RefreshSession.updateMany({ user: user._id }, { isRevoked: true });

  return sendSuccess(res, 200, 'Password has been reset successfully. Please log in.');
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) throw new ApiError(400, 'Verification token is required.');

  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(token),
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpires');

  if (!user) {
    throw new ApiError(400, 'Email verification token is invalid or expired.');
  }

  user.emailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpires = null;
  await user.save();

  return sendSuccess(res, 200, 'Email verified successfully.');
});

module.exports = {
  registerCustomer,
  registerOwner,
  loginPublic,
  loginAdmin,
  refreshPublic,
  refreshAdmin,
  logoutPublic,
  logoutAdmin,
  getMePublic,
  getMeAdmin,
  forgotPassword,
  resetPassword,
  verifyEmail,
};
