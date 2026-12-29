import nodemailer from "nodemailer";
import type { MailSmtpConfig } from "./mail-config";

export type SendMailInput = {
  to: string[];
  cc?: string[];
  subject: string;
  text: string;
  html: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | Uint8Array;
    contentType?: string;
  }>;
};

export function createMailTransport(config: MailSmtpConfig) {
  const secure = config.secure || config.port === 465;
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure,
    requireTLS: !secure && config.port === 587,
    connectionTimeout: 12_000,
    greetingTimeout: 12_000,
    socketTimeout: 20_000,
    auth:
      config.username || config.password
        ? { user: config.username || config.fromEmail, pass: config.password }
        : undefined,
  });
}

export async function verifyMailTransport(config: MailSmtpConfig) {
  const transport = createMailTransport(config);
  try {
    await transport.verify();
  } finally {
    transport.close();
  }
}

export async function sendMail(config: MailSmtpConfig, input: SendMailInput) {
  const transport = createMailTransport(config);
  try {
    const from = config.fromName
      ? `"${config.fromName}" <${config.fromEmail}>`
      : config.fromEmail;
    await transport.sendMail({
      from,
      to: input.to.join(", "),
      cc: input.cc?.length ? input.cc.join(", ") : undefined,
      subject: input.subject,
      text: input.text,
      html: input.html,
      attachments: input.attachments?.map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.content),
        contentType: a.contentType,
      })),
    });
  } finally {
    transport.close();
  }
}
