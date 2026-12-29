const AuditLog = require('../models/AuditLog');

const logAudit = async ({ req, actor, action, targetModel = '', targetId = '', details = {} }) => {
  try {
    const user = actor || req?.admin || req?.user;
    await AuditLog.create({
      actor: user?._id || null,
      actorRole: user?.role || 'system',
      actorEmail: user?.email || '',
      action,
      targetModel,
      targetId: targetId ? String(targetId) : '',
      details,
      ipAddress: req?.ip || req?.socket?.remoteAddress || '',
    });
  } catch (err) {
    console.error('[AUDIT LOG ERROR]', err.message);
  }
};

module.exports = { logAudit };
