import { NextRequest } from "next/server";
import { getSessionUser, requireRole } from "@/lib/auth";
import { jsonOk, handleApiError } from "@/lib/api-utils";
import {
  getMailSmtpConfig,
  saveMailSmtpConfig,
  toPublicMailConfig,
} from "@/lib/mail-config";
import { z } from "zod";

const saveSchema = z.object({
  host: z.string().min(1),
  port: z.number().int().min(1).max(65535),
  secure: z.boolean(),
  username: z.string(),
  password: z.string().optional(),
  fromName: z.string(),
  fromEmail: z.string().email(),
});

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser(request);
    if (!user) return handleApiError(new Error("FORBIDDEN"));
    const config = await getMailSmtpConfig();
    return jsonOk(toPublicMailConfig(config));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUser(request);
    if (!user) return handleApiError(new Error("FORBIDDEN"));
    requireRole(user, "Admin");

    const body = saveSchema.parse(await request.json());
    const saved = await saveMailSmtpConfig(body);
    return jsonOk(saved);
  } catch (error) {
    return handleApiError(error);
  }
}
