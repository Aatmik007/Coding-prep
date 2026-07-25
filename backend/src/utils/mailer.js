const nodemailer = require('nodemailer');
const env = require('../config/env');

// If SMTP_HOST isn't set, we fall back to nodemailer's jsonTransport,
// which never opens a real network connection - it just resolves with the
// message it *would* have sent. We then log that to the console. This
// keeps every code path in this file real and runnable (no stubs), while
// letting Phase 2 be fully testable locally without real SMTP credentials.
const transporter = env.smtp.host
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    })
  : nodemailer.createTransport({ jsonTransport: true });

async function sendMail({ to, subject, html }) {
  const info = await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
  });

  if (!env.smtp.host) {
    console.log(`\n[dev email] to=${to}\n[dev email] subject=${subject}\n${html}\n`);
  }

  return info;
}

module.exports = { sendMail };