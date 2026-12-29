import prisma from "./db";
import { INVOICE_BILLER } from "./invoice-form-config";

export { SMTP_PRESETS } from "./mail-presets";

export const MAIL_SETTING_KEY = "mail_smtp";
const PASSWORD_MASK = "********";

export type MailSmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
};

export type PublicMailSmtpConfig = Omit<MailSmtpConfig, "password"> & {
  hasPassword: boolean;
  configured: boolean;
};

function fromEnv(): Partial<MailSmtpConfig> {
  const host = process.env.SMTP_HOST?.trim();
  const username = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASS ?? "";
  const fromEmail = process.env.SMTP_FROM?.trim() || username || "";
  if (!host && !username && !password) return {};
  return {
    host: host ?? "",
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    username: username ?? "",
    password,
    fromName: process.env.SMTP_FROM_NAME?.trim() || INVOICE_BILLER.name,
    fromEmail,
  };
}

function asConfig(value: unknown): MailSmtpConfig | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const host = typeof v.host === "string" ? v.host.trim() : "";
  const username = typeof v.username === "string" ? v.username.trim() : "";
  const fromEmail = typeof v.fromEmail === "string" ? v.fromEmail.trim() : "";
  const password = typeof v.password === "string" ? v.password : "";
  if (!host && !username && !fromEmail && !password) return null;
  return {
    host,
    port: Number(v.port || 587),
    secure: Boolean(v.secure),
    username,
    password,
    fromName:
      typeof v.fromName === "string" && v.fromName.trim()
        ? v.fromName.trim()
        : INVOICE_BILLER.name,
    fromEmail: fromEmail || username,
  };
}

export async function getMailSmtpConfig(): Promise<MailSmtpConfig | null> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: MAIL_SETTING_KEY },
  });
  const stored = asConfig(row?.value);
  if (stored?.host && stored.fromEmail && stored.password) return stored;

  const env = fromEnv();
  if (env.host && env.fromEmail && env.password) {
    return {
      host: env.host,
      port: env.port ?? 587,
      secure: env.secure ?? false,
      username: env.username ?? "",
      password: env.password,
      fromName: env.fromName ?? INVOICE_BILLER.name,
      fromEmail: env.fromEmail,
    };
  }
  if (stored?.host) {
    return {
      ...stored,
      password: stored.password || env.password || "",
      username: stored.username || env.username || "",
      fromEmail: stored.fromEmail || env.fromEmail || stored.username,
    };
  }
  return null;
}

export function isMailConfigured(config: MailSmtpConfig | null): boolean {
  return Boolean(config?.host && config.port && config.fromEmail && config.password);
}

export function toPublicMailConfig(
  config: MailSmtpConfig | null
): PublicMailSmtpConfig {
  if (!config) {
    return {
      host: "",
      port: 587,
      secure: false,
      username: "",
      fromName: INVOICE_BILLER.name,
      fromEmail: "",
      hasPassword: false,
      configured: false,
    };
  }
  return {
    host: config.host,
    port: config.port,
    secure: config.secure,
    username: config.username,
    fromName: config.fromName,
    fromEmail: config.fromEmail,
    hasPassword: Boolean(config.password),
    configured: isMailConfigured(config),
  };
}

export async function saveMailSmtpConfig(
  input: Partial<MailSmtpConfig> & { password?: string }
): Promise<PublicMailSmtpConfig> {
  const current = await getMailSmtpConfig();
  const password =
    !input.password || input.password === PASSWORD_MASK
      ? current?.password ?? ""
      : input.password;

  const next: MailSmtpConfig = {
    host: (input.host ?? current?.host ?? "").trim(),
    port: Number(input.port ?? current?.port ?? 587),
    secure: input.secure ?? current?.secure ?? false,
    username: (input.username ?? current?.username ?? "").trim(),
    password,
    fromName: (input.fromName ?? current?.fromName ?? INVOICE_BILLER.name).trim(),
    fromEmail: (input.fromEmail ?? current?.fromEmail ?? "").trim(),
  };

  if (!next.host) throw new Error("SMTP 서버 주소를 입력하세요.");
  if (!next.fromEmail) throw new Error("발신 메일 주소를 입력하세요.");
  if (!next.password) throw new Error("SMTP 비밀번호를 입력하세요.");

  await prisma.systemSetting.upsert({
    where: { key: MAIL_SETTING_KEY },
    create: { key: MAIL_SETTING_KEY, value: next, description: "SMTP mail server" },
    update: { value: next },
  });

  return toPublicMailConfig(next);
}

export function parseRecipients(raw: string): string[] {
  return raw
    .split(/[,\s;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
