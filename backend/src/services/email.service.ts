import nodemailer from 'nodemailer';
import { env } from '../config/env';

export interface EmailSendResult {
  status: 'sent' | 'pending_config' | 'failed';
  messageId?: string;
  error?: string;
}

function createTransporter() {
  if (!env.isEmailConfigured) {
    return null;
  }

  return nodemailer.createTransport({
    host: env.EMAIL_HOST,
    port: env.EMAIL_PORT,
    secure: env.EMAIL_PORT === 465,
    auth: {
      user: env.EMAIL_USER,
      pass: env.EMAIL_PASSWORD,
    },
  });
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailSendResult> {
  const transporter = createTransporter();

  if (!transporter) {
    if (env.NODE_ENV !== 'test') {
      console.info(
        `[EmailService] SMTP awaiting configuration. Email to ${params.to} ("${params.subject}") marked as pending_config.`
      );
    }
    return { status: 'pending_config' };
  }

  try {
    const info = await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    return { status: 'sent', messageId: info.messageId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'SMTP delivery failed';
    console.error('[EmailService] Failed to send email:', message);
    return { status: 'failed', error: message };
  }
}

export async function sendVerificationEmail(params: {
  to: string;
  organizationName: string;
  verificationUrl: string;
}): Promise<EmailSendResult> {
  return sendEmail({
    to: params.to,
    subject: `Verify your EventFlow organization account — ${params.organizationName}`,
    text: `Welcome to EventFlow, ${params.organizationName}! Verify your email here: ${params.verificationUrl}`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #111827;">
        <h2 style="margin-bottom: 8px; color: #4F46E5;">Verify Your Organization Email</h2>
        <p>Hello ${params.organizationName},</p>
        <p>Thank you for registering on <strong>EventFlow</strong>. Please confirm your email address to activate full publishing capabilities:</p>
        <p style="margin: 24px 0;">
          <a href="${params.verificationUrl}" style="background: #4F46E5; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">Verify Email Address</a>
        </p>
        <p style="font-size: 13px; color: #6B7280;">If you did not create this account, you can safely ignore this message.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
}): Promise<EmailSendResult> {
  return sendEmail({
    to: params.to,
    subject: 'Reset your EventFlow password',
    text: `Reset your EventFlow password using this link (valid for 1 hour): ${params.resetUrl}`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #111827;">
        <h2 style="margin-bottom: 8px; color: #4F46E5;">Password Reset Request</h2>
        <p>We received a request to reset your EventFlow password. This link expires in 1 hour.</p>
        <p style="margin: 24px 0;">
          <a href="${params.resetUrl}" style="background: #4F46E5; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">Reset Password</a>
        </p>
        <p style="font-size: 13px; color: #6B7280;">If you did not request a password reset, no action is required.</p>
      </div>
    `,
  });
}

export async function sendRegistrationConfirmationEmail(params: {
  to: string;
  participantName: string;
  eventTitle: string;
  eventDate: string;
  startTime: string;
  venueSummary: string;
  ticketCategoryName: string;
  registrationCode: string;
  ticketUrl: string;
}): Promise<EmailSendResult> {
  return sendEmail({
    to: params.to,
    subject: `Registration Confirmed: ${params.eventTitle} [${params.registrationCode}]`,
    text: `Hi ${params.participantName}, your free registration for ${params.eventTitle} (${params.ticketCategoryName}) is confirmed. Registration ID: ${params.registrationCode}. View ticket: ${params.ticketUrl}`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #E5E7EB; border-radius: 12px; color: #111827;">
        <h2 style="margin-top: 0; color: #4F46E5;">You're Registered!</h2>
        <p>Hi <strong>${params.participantName}</strong>,</p>
        <p>Your free registration for <strong>${params.eventTitle}</strong> has been confirmed.</p>
        <div style="background: #F9FAFB; padding: 16px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 4px 0;"><strong>Registration ID:</strong> ${params.registrationCode}</p>
          <p style="margin: 4px 0;"><strong>Ticket Pass:</strong> ${params.ticketCategoryName} (Free)</p>
          <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${params.eventDate} at ${params.startTime}</p>
          <p style="margin: 4px 0;"><strong>Location:</strong> ${params.venueSummary}</p>
        </div>
        <p style="margin: 24px 0;">
          <a href="${params.ticketUrl}" style="background: #4F46E5; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">View Digital QR Ticket</a>
        </p>
      </div>
    `,
  });
}
