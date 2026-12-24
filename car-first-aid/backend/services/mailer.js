import nodemailer from 'nodemailer';
import { getAppUrl } from '../config/appUrl.js';
import Logger from '../utils/logger.js';

const settings = () => ({
  host: process.env.SMTP_HOST?.trim() || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 465,
  user: process.env.SMTP_USER?.trim(),
  // Google shows app passwords in groups of four; the spaces are not part of them.
  pass: process.env.SMTP_PASS?.replace(/\s/g, '')
});

export const isMailConfigured = () => {
  const { user, pass } = settings();
  return Boolean(user && pass);
};

const createTransport = () => {
  const { host, port, user, pass } = settings();
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    // Never send the password over an unencrypted connection.
    requireTLS: host !== '127.0.0.1',
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000
  });
};

const sendMail = ({ to, subject, lines, link }) =>
  createTransport().sendMail({
    from: { name: 'CarFirstAid', address: process.env.MAIL_FROM?.trim() || settings().user },
    to,
    subject,
    text: [...lines.slice(0, 1), ...(link ? [link.url] : []), ...lines.slice(1)].join('\n\n'),
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#23272f;max-width:480px;margin:auto">
<h1 style="font-size:22px;color:#2563eb">CarFirstAid</h1>
<p>${lines[0]}</p>
${link ? `<p><a href="${link.url}" style="display:inline-block;padding:12px 24px;border-radius:12px;background:#2563eb;color:#fff;font-weight:bold;text-decoration:none">${link.label}</a></p>` : ''}
${lines.slice(1).map((line) => `<p>${line}</p>`).join('\n')}
</div>`
  });

// The emails leave out the account's name: whoever registered chose it, and
// that need not be the owner of the address.
export const sendResetEmail = (to, url) =>
  sendMail({
    to,
    subject: 'Reset your CarFirstAid password',
    lines: [
      'Someone asked to reset the password of your CarFirstAid account. To choose a new one, open this link within one hour:',
      'If it was not you, ignore this email. Your password stays the same.'
    ],
    link: { url, label: 'Choose a new password' }
  });

export const sendPasswordChangedEmail = (to, url) =>
  sendMail({
    to,
    subject: 'Your CarFirstAid password was changed',
    lines: [
      'The password of your CarFirstAid account was just changed, and your other devices were logged out.',
      `If it was not you, reset your password now: ${url}`
    ]
  });

// For /api/health. Remembered for a while: anyone can call it, and mail
// providers block accounts that log in too often.
const CHECK_INTERVAL = 10 * 60 * 1000;
let lastCheck = null;

const checkMail = async () => {
  try {
    await createTransport().verify();
    return 'connected';
  } catch (error) {
    Logger.error(`Mail check failed: ${error.message}`);
    return error.code === 'EAUTH' ? 'wrong SMTP_USER or SMTP_PASS' : 'unreachable (check SMTP_HOST and SMTP_PORT)';
  }
};

export const getMailStatus = () => {
  if (!isMailConfigured()) return 'not configured';
  if (!getAppUrl()) return 'set APP_URL to the address of the site';
  if (!lastCheck || Date.now() - lastCheck.time > CHECK_INTERVAL) {
    lastCheck = { time: Date.now(), result: checkMail() };
  }
  return lastCheck.result;
};
