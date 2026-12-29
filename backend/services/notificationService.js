const Notification = require('../models/Notification');
const env = require('../config/env');
const { sendEmail } = require('./emailService');

const notifyUser = async ({
  recipient,
  recipientEmail,
  title,
  message,
  type = 'system',
  link = '',
  sendMail = false,
}) => {
  let emailResult = { status: 'not_applicable', error: '' };
  if (sendMail && recipientEmail) {
    emailResult = await sendEmail({
      to: recipientEmail,
      subject: `Coxora Estate — ${title}`,
      text: message,
      html: `
        <div style="font-family: Arial, sans-serif; background:#FAF7F0; padding:24px;">
          <div style="max-width:560px; margin:auto; background:#fff; border:1px solid #DCC18B; padding:24px; border-radius:8px;">
            <h2 style="color:#B68A42; margin-top:0;">Coxora Estate</h2>
            <h3 style="color:#222;">${title}</h3>
            <p style="color:#444; line-height:1.6;">${message}</p>
            <p style="color:#737373; font-size:12px; margin-top:24px;">This is an automated notification from Coxora Estate.</p>
          </div>
        </div>
      `,
    });
  }

  return Notification.create({
    recipient,
    recipientRole: 'user',
    title,
    message,
    type,
    link,
    emailStatus: emailResult.status,
    emailError: emailResult.error,
  });
};

const notifyAdmins = async ({ title, message, type = 'system', link = '' }) => {
  let emailResult = { status: 'not_applicable', error: '' };
  if (env.ADMIN_NOTIFICATION_EMAIL) {
    emailResult = await sendEmail({
      to: env.ADMIN_NOTIFICATION_EMAIL,
      subject: `[Admin] Coxora Estate — ${title}`,
      text: message,
    });
  }

  return Notification.create({
    recipient: null,
    recipientRole: 'admin',
    title,
    message,
    type,
    link,
    emailStatus: emailResult.status,
    emailError: emailResult.error,
  });
};

module.exports = { notifyUser, notifyAdmins };
