import nodemailer from 'nodemailer';
import { google } from 'googleapis';
import Handlebars from 'handlebars';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class EmailService {
  constructor() {
    this.transporter = null;
    this.templates = new Map();
    this.initializeTransporter();
    this.loadTemplates();
  }

  async initializeTransporter() {
    try {
      if (process.env.EMAIL_SERVICE === 'gmail') {
        const OAuth2 = google.auth.OAuth2;
        const oauth2Client = new OAuth2(
          process.env.GMAIL_CLIENT_ID,
          process.env.GMAIL_CLIENT_SECRET,
          "https://developers.google.com/oauthplayground"
        );

        oauth2Client.setCredentials({
          refresh_token: process.env.GMAIL_REFRESH_TOKEN
        });

        const accessToken = await oauth2Client.getAccessToken();

        this.transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            type: 'OAuth2',
            user: process.env.GMAIL_USER,
            clientId: process.env.GMAIL_CLIENT_ID,
            clientSecret: process.env.GMAIL_CLIENT_SECRET,
            refreshToken: process.env.GMAIL_REFRESH_TOKEN,
            accessToken: accessToken.token
          }
        });
      } else {
        this.transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: process.env.SMTP_PORT,
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });
      }

      // Verify connection
      await this.transporter.verify();
      logger.info('✅ Email transporter ready');
    } catch (error) {
      logger.error('❌ Email transporter error:', error);
      this.transporter = null;
    }
  }

  async loadTemplates() {
    try {
      const templatesDir = path.join(__dirname, '../templates/email');
      
      // Create templates directory if it doesn't exist
      try {
        await fs.access(templatesDir);
      } catch {
        await fs.mkdir(templatesDir, { recursive: true });
        
        // Create default templates
        const defaultTemplates = {
          'welcome.hbs': this.getDefaultWelcomeTemplate(),
          'verification.hbs': this.getDefaultVerificationTemplate(),
          'password-reset.hbs': this.getDefaultPasswordResetTemplate(),
          'notification.hbs': this.getDefaultNotificationTemplate(),
          'project-invite.hbs': this.getDefaultProjectInviteTemplate(),
        };
        
        for (const [filename, content] of Object.entries(defaultTemplates)) {
          await fs.writeFile(path.join(templatesDir, filename), content);
        }
      }
      
      // Load all .hbs files
      const files = await fs.readdir(templatesDir);
      const hbsFiles = files.filter(file => file.endsWith('.hbs'));
      
      for (const file of hbsFiles) {
        const templatePath = path.join(templatesDir, file);
        const templateContent = await fs.readFile(templatePath, 'utf-8');
        const templateName = file.replace('.hbs', '');
        this.templates.set(templateName, Handlebars.compile(templateContent));
      }
      
      logger.info(`✅ Loaded ${this.templates.size} email templates`);
    } catch (error) {
      logger.error('❌ Error loading email templates:', error);
    }
  }

  async sendEmail(options) {
    if (!this.transporter) {
      throw new Error('Email transporter not initialized');
    }

    const {
      to,
      subject,
      template = 'notification',
      data = {},
      cc = [],
      bcc = [],
      attachments = [],
      replyTo,
      priority = 'normal'
    } = options;

    try {
      // Get template
      const templateFn = this.templates.get(template);
      if (!templateFn) {
        throw new Error(`Template "${template}" not found`);
      }

      // Prepare email data
      const emailData = {
        ...data,
        year: new Date().getFullYear(),
        appName: 'OmniMind AI',
        appUrl: process.env.FRONTEND_URL || 'https://app.omnimind.ai',
        supportEmail: 'support@omnimind.ai'
      };

      // Render HTML
      const html = templateFn(emailData);

      // Prepare email options
      const mailOptions = {
        from: {
          name: process.env.EMAIL_FROM_NAME || 'OmniMind AI Platform',
          address: process.env.EMAIL_FROM_ADDRESS || 'noreply@omnimind.ai'
        },
        to,
        subject,
        html,
        cc,
        bcc,
        attachments,
        replyTo,
        priority,
        headers: {
          'X-Priority': priority === 'high' ? '1' : '3',
          'X-Mailer': 'OmniMind AI Platform',
          'List-Unsubscribe': `<mailto:unsubscribe@omnimind.ai?subject=Unsubscribe>`,
        }
      };

      // Send email
      const info = await this.transporter.sendMail(mailOptions);
      
      logger.info(`📧 Email sent to ${to} [${info.messageId}]`);
      
      return {
        success: true,
        messageId: info.messageId,
        response: info.response
      };
    } catch (error) {
      logger.error('❌ Error sending email:', error);
      throw error;
    }
  }

  async sendWelcomeEmail(user) {
    return this.sendEmail({
      to: user.email,
      subject: 'Welcome to OmniMind AI Platform!',
      template: 'welcome',
      data: {
        name: user.name,
        email: user.email,
        loginUrl: `${process.env.FRONTEND_URL}/login`,
        dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`,
        features: [
          'Intelligent Project Management',
          'AI Voice Assistant',
          'Smart Schedule Creator',
          'Error Detection System',
          'Real-time Notifications'
        ]
      }
    });
  }

  async sendVerificationEmail(user, token) {
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
    
    return this.sendEmail({
      to: user.email,
      subject: 'Verify Your Email Address',
      template: 'verification',
      data: {
        name: user.name,
        verificationUrl,
        expiresIn: '24 hours'
      },
      priority: 'high'
    });
  }

  async sendPasswordResetEmail(user, token) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
    
    return this.sendEmail({
      to: user.email,
      subject: 'Reset Your Password',
      template: 'password-reset',
      data: {
        name: user.name,
        resetUrl,
        expiresIn: '1 hour',
        ip: user.lastLoginIp || 'Unknown'
      },
      priority: 'high'
    });
  }

  async sendProjectInviteEmail(invite) {
    const inviteUrl = `${process.env.FRONTEND_URL}/invite/${invite.token}`;
    
    return this.sendEmail({
      to: invite.email,
      subject: `You've been invited to join "${invite.projectTitle}"`,
      template: 'project-invite',
      data: {
        inviterName: invite.inviterName,
        projectTitle: invite.projectTitle,
        role: invite.role,
        inviteUrl,
        expiresAt: new Date(invite.expiresAt).toLocaleDateString()
      }
    });
  }

  async sendNotificationEmail(user, notification) {
    return this.sendEmail({
      to: user.email,
      subject: notification.title,
      template: 'notification',
      data: {
        name: user.name,
        title: notification.title,
        message: notification.message,
        actionUrl: notification.actionUrl,
        priority: notification.priority,
        timestamp: new Date().toLocaleString()
      },
      priority: notification.priority === 'critical' ? 'high' : 'normal'
    });
  }

  async sendWeeklyReport(user, reportData) {
    return this.sendEmail({
      to: user.email,
      subject: `Your Weekly Productivity Report - ${new Date().toLocaleDateString()}`,
      template: 'weekly-report',
      data: {
        name: user.name,
        week: reportData.week,
        projectsCompleted: reportData.projectsCompleted,
        tasksCompleted: reportData.tasksCompleted,
        timeSaved: reportData.timeSaved,
        productivityScore: reportData.productivityScore,
        topProjects: reportData.topProjects,
        recommendations: reportData.recommendations
      }
    });
  }

  async sendBillingReceipt(user, payment) {
    return this.sendEmail({
      to: user.email,
      subject: `Payment Receipt - ${payment.id}`,
      template: 'billing-receipt',
      data: {
        name: user.name,
        receiptNumber: payment.id,
        date: new Date(payment.date).toLocaleDateString(),
        amount: payment.amount,
        currency: payment.currency,
        plan: payment.plan,
        period: payment.period,
        nextBillingDate: new Date(payment.nextBillingDate).toLocaleDateString()
      }
    });
  }

  // Default template getters
  getDefaultWelcomeTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to OmniMind AI</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
        .feature { background: white; padding: 15px; margin: 15px 0; border-radius: 8px; border-left: 4px solid #667eea; }
        .button { display: inline-block; background: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Welcome to OmniMind AI! 🎉</h1>
        <p>Your intelligent assistant for work management</p>
    </div>
    <div class="content">
        <p>Hi {{name}},</p>
        <p>Welcome to OmniMind AI Platform! We're excited to have you on board.</p>
        
        <h3>What you can do:</h3>
        {{#each features}}
        <div class="feature">
            <strong>{{this}}</strong>
        </div>
        {{/each}}
        
        <p>Get started by exploring your dashboard:</p>
        <a href="{{dashboardUrl}}" class="button">Go to Dashboard</a>
        
        <p>Need help? Check out our <a href="{{appUrl}}/help">help center</a> or contact our support team.</p>
        
        <p>Best regards,<br>The OmniMind Team</p>
    </div>
    <div class="footer">
        <p>&copy; {{year}} OmniMind AI Platform. All rights reserved.</p>
        <p><a href="{{appUrl}}/unsubscribe">Unsubscribe</a> | <a href="{{appUrl}}/privacy">Privacy Policy</a></p>
    </div>
</body>
</html>
    `;
  }

  getDefaultVerificationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your Email</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #f0f9ff; padding: 20px; text-align: center; border-radius: 10px; border: 2px solid #bae6fd; }
        .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .code { font-family: monospace; background: #f3f4f6; padding: 10px; border-radius: 5px; margin: 10px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="header">
        <h2>Verify Your Email Address</h2>
    </div>
    
    <p>Hi {{name}},</p>
    <p>Thank you for signing up! Please verify your email address by clicking the button below:</p>
    
    <div style="text-align: center;">
        <a href="{{verificationUrl}}" class="button">Verify Email Address</a>
    </div>
    
    <p>Or copy and paste this link in your browser:</p>
    <div class="code">{{verificationUrl}}</div>
    
    <p>This link will expire in {{expiresIn}}.</p>
    
    <p>If you didn't create an account, you can safely ignore this email.</p>
    
    <div class="footer">
        <p>&copy; {{year}} OmniMind AI Platform</p>
    </div>
</body>
</html>
    `;
  }

  getDefaultPasswordResetTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Your Password</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .warning { background: #fef2f2; border: 2px solid #fecaca; padding: 15px; border-radius: 8px; margin: 20px 0; }
        .button { display: inline-block; background: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="warning">
        <h3>Password Reset Request</h3>
        <p>A password reset was requested for your account from IP: {{ip}}</p>
    </div>
    
    <p>Hi {{name}},</p>
    <p>Click the button below to reset your password:</p>
    
    <div style="text-align: center;">
        <a href="{{resetUrl}}" class="button">Reset Password</a>
    </div>
    
    <p>If you didn't request this, please ignore this email or contact support if you have concerns.</p>
    
    <p>This link expires in {{expiresIn}}.</p>
    
    <div class="footer">
        <p>&copy; {{year}} OmniMind AI Platform</p>
        <p><a href="{{appUrl}}/security">Security Tips</a></p>
    </div>
</body>
</html>
    `;
  }

  getDefaultNotificationTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{title}}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .priority-high { border-left: 4px solid #dc2626; }
        .priority-medium { border-left: 4px solid #f59e0b; }
        .priority-low { border-left: 4px solid #3b82f6; }
        .notification { background: #f8fafc; padding: 20px; margin: 20px 0; border-radius: 8px; }
        .button { display: inline-block; background: #3b82f6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="notification priority-{{priority}}">
        <h3>{{title}}</h3>
        <p>{{message}}</p>
        <p><small>{{timestamp}}</small></p>
        
        {{#if actionUrl}}
        <div style="margin-top: 20px;">
            <a href="{{actionUrl}}" class="button">View Details</a>
        </div>
        {{/if}}
    </div>
    
    <p>Hi {{name}},</p>
    <p>You received this notification from OmniMind AI Platform.</p>
    
    <div class="footer">
        <p>&copy; {{year}} OmniMind AI Platform</p>
        <p><a href="{{appUrl}}/notifications/settings">Manage Notification Preferences</a></p>
    </div>
</body>
</html>
    `;
  }

  getDefaultProjectInviteTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Project Invitation</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .invite-card { background: #f0f9ff; border: 2px solid #bae6fd; padding: 25px; border-radius: 10px; margin: 20px 0; }
        .button { display: inline-block; background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; }
        .role-badge { display: inline-block; background: #d1fae5; color: #065f46; padding: 4px 12px; border-radius: 20px; font-size: 0.9em; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="invite-card">
        <h2>📋 Project Invitation</h2>
        <p><strong>{{inviterName}}</strong> has invited you to join their project:</p>
        <h3>"{{projectTitle}}"</h3>
        <p>Role: <span class="role-badge">{{role}}</span></p>
    </div>
    
    <p>Click the button below to accept this invitation:</p>
    
    <div style="text-align: center; margin: 30px 0;">
        <a href="{{inviteUrl}}" class="button">Accept Invitation</a>
    </div>
    
    <p><strong>Note:</strong> This invitation will expire on {{expiresAt}}.</p>
    
    <p>If you don't have an OmniMind account yet, you'll be prompted to create one when you click the link.</p>
    
    <div class="footer">
        <p>&copy; {{year}} OmniMind AI Platform</p>
        <p><a href="{{appUrl}}/help/collaboration">Learn about Collaboration</a></p>
    </div>
</body>
</html>
    `;
  }
}

export default new EmailService();