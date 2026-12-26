import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export interface EmailNotificationPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendEmailNotification(payload: EmailNotificationPayload): Promise<{ delivered: boolean; mode: 'smtp' | 'preview'; previewInfo?: string }> {
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: env.SMTP_FROM,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });

    return { delivered: true, mode: 'smtp', previewInfo: info.messageId };
  }

  // Safe local/dev preview sink when SMTP credentials are not configured
  console.log(`[DATACORE EMAIL PREVIEW] To: ${payload.to} | Subject: ${payload.subject}`);
  return {
    delivered: true,
    mode: 'preview',
    previewInfo: `Logged notification for ${payload.to} (configure SMTP_HOST/USER/PASS for live delivery)`,
  };
}
