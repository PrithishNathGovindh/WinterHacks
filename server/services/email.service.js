const nodemailer = require('nodemailer');

const isEmailConfigured = () => Boolean(process.env.EMAIL && process.env.PASS);

const sendMail = async (email, subject, message) => {
  const user = process.env.EMAIL;
  const pass = process.env.PASS;

  if (!isEmailConfigured()) {
    console.warn('[email] EMAIL/PASS not configured in server/.env; email not sent.');
    return { sent: false, reason: 'Email service is not configured on the server.' };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user,
        pass
      }
    });

    const options = {
      from: user,
      to: email,
      subject,
      html: message
    };

    await transporter.sendMail(options);
    console.log('[email] Email sent successfully');
    return { sent: true };
  } catch (error) {
    console.error('[email] Unable to send email:', error.message);
    return { sent: false, reason: 'Failed to send email. Please check server email configuration.' };
  }
};

sendMail.isEmailConfigured = isEmailConfigured;
module.exports = sendMail;