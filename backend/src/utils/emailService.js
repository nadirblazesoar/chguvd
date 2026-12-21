const nodemailer = require('nodemailer');
const logger = require('./logger');

/**
 * @desc    Send password reset email
 * @param   {string} email - User email
 * @param   {string} resetToken - Reset token
 * @param   {string} baseURL - Frontend base URL
 */
const sendPasswordResetEmail = async (email, resetToken, baseURL = 'http://localhost:5173') => {
  try {
    // Check if email credentials are configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD || process.env.EMAIL_USER === 'your-email@gmail.com') {
      logger.info('⚠️  Email service not configured. Reset email would be sent to:', email);

      logger.info('\n💡 To enable real emails, configure EMAIL_SERVICE, EMAIL_USER, and EMAIL_PASSWORD in .env file');
      return true; // Return success for testing
    }

    // Create transporter (configure with your email service)
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });

    // Reset link with token
    const resetLink = `${baseURL}/reset-password/${resetToken}`;

    // Email HTML template
    const htmlTemplate = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0A0A0A; color: #fff; padding: 40px 20px; border-radius: 8px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h2 style="color: #2563eb; font-size: 28px; margin: 0;">EventSphere</h2>
          <p style="color: #999; font-size: 14px; margin: 5px 0 0 0;">Password Reset Request</p>
        </div>

        <div style="background: #121212; padding: 30px; border-radius: 6px; border: 1px solid #ffffff0d;">
          <p style="font-size: 16px; margin: 0 0 20px 0;">
            Hello <strong>${email.split('@')[0]}</strong>,
          </p>
          
          <p style="color: #ccc; font-size: 14px; line-height: 1.6; margin: 0 0 25px 0;">
            We received a request to reset your password. Click the button below to create a new password. This link will expire in <strong>10 minutes</strong>.
          </p>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="display: inline-block; background: #2563eb; color: #fff; padding: 14px 40px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
              Reset Password
            </a>
          </div>

          <p style="color: #999; font-size: 13px; margin: 30px 0 0 0; border-top: 1px solid #ffffff0d; padding-top: 20px;">
            Or copy and paste this link in your browser:<br/>
            <code style="background: #0A0A0A; padding: 8px 12px; border-radius: 4px; word-break: break-all; color: #2563eb;">
              ${resetLink}
            </code>
          </p>

          <p style="color: #666; font-size: 12px; margin: 20px 0 0 0;">
            If you didn't request a password reset, you can safely ignore this email. Your account is secure.
          </p>
        </div>

        <div style="text-align: center; margin-top: 30px; color: #666; font-size: 12px;">
          <p style="margin: 0;">© 2026 EventSphere. All rights reserved.</p>
        </div>
      </div>
    `;

    // Send email
    const mailOptions = {
      from: `"EventSphere" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Password Reset Request - EventSphere',
      html: htmlTemplate
    };

    await transporter.sendMail(mailOptions);
    logger.info(`✅ Password reset email sent to ${email}`);
    return true;
  } catch (error) {
    logger.error('❌ Email service error:', error.message);
    throw new Error('Failed to send email');
  }
};

/**
 * @desc    Send welcome email to new user
 * @param   {string} email - User email
 * @param   {string} name - User name
 */
const sendWelcomeEmail = async (email, name) => {
  try {
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });

    const htmlTemplate = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0A0A0A; color: #fff; padding: 40px 20px; border-radius: 8px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h2 style="color: #2563eb; font-size: 28px; margin: 0;">EventSphere</h2>
        </div>

        <div style="background: #121212; padding: 30px; border-radius: 6px; border: 1px solid #ffffff0d;">
          <p style="font-size: 16px; margin: 0 0 20px 0;">
            Welcome to <strong>EventSphere</strong>, ${name}!
          </p>
          
          <p style="color: #ccc; font-size: 14px; line-height: 1.6; margin: 0 0 25px 0;">
            Your account has been successfully created. You can now log in and start exploring the platform.
          </p>

          <p style="color: #999; font-size: 13px;">
            If you have any questions, please don't hesitate to contact our support team.
          </p>
        </div>
      </div>
    `;

    const mailOptions = {
      from: `"EventSphere" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Welcome to EventSphere',
      html: htmlTemplate
    };

    await transporter.sendMail(mailOptions);
    logger.info(`✅ Welcome email sent to ${email}`);
    return true;
  } catch (error) {
    logger.error('❌ Email service error:', error.message);
    // Don't throw error for welcome email - account creation shouldn't fail
    return false;
  }
};

module.exports = {
  sendPasswordResetEmail,
  sendWelcomeEmail
};
