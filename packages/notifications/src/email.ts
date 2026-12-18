/** SMTP email for the email channel. The administrator configures one server for the whole instance. */
import nodemailer from "nodemailer";
import type { EmailSender } from "./providers";

export interface SmtpConfig {
  host: string;
  port: number;
  /** true = TLS from the start (465); false = STARTTLS when offered (587/25). */
  secure: boolean;
  user?: string | undefined;
  password?: string | undefined;
  from: string;
}

export function createSmtpSender(config: SmtpConfig): EmailSender {
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    requireTLS: !config.secure && config.port !== 25,
    auth: config.user ? { user: config.user, pass: config.password ?? "" } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return async (to, message) => {
    await transport.sendMail({
      from: config.from,
      to,
      subject: message.title,
      text: `${message.body}${message.url ? `\n\n${message.url}` : ""}\n\n-- \nSent by CertForge. Change reminders under Settings → Notifications.`,
    });
  };
}
