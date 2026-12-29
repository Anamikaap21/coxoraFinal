const nodemailer = require('nodemailer');
const env = require('../config/env');

const isSmtpConfigured = () =>
  Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

let cachedTransporter = null;

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
};

const sendEmail = async ({ to, subject, text, html }) => {
  if (!to || !isSmtpConfigured()) {
    return { status: 'unavailable', error: 'SMTP is not configured on the server.' };
  }
  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from: env.SMTP_FROM || env.SMTP_USER,
      to,
      subject,
      text,
      html: html || `<div style="font-family: Arial, sans-serif; color:#222;">${text}</div>`,
    });
    return { status: 'sent', error: '' };
  } catch (err) {
    return { status: 'failed', error: err.message || 'Email delivery failed.' };
  }
};

module.exports = { isSmtpConfigured, sendEmail };
