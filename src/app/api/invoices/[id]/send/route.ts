import { NextRequest } from "next/server";
import { getSessionUser, requireRole } from "@/lib/auth";
import { jsonOk, handleApiError, serializeBigInt } from "@/lib/api-utils";
import { sendInvoiceEmail } from "@/lib/services/invoice-mail-service";
import { z } from "zod";

const sendSchema = z.object({
  to: z.string().optional(),
  cc: z.string().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser(request);
    if (!user) return handleApiError(new Error("FORBIDDEN"));
    requireRole(user, "BillingManager", "Approver");

    const { id } = await params;
    const body = sendSchema.parse(await request.json().catch(() => ({})));
    const invoice = await sendInvoiceEmail(id, user.id, body);
    return jsonOk(serializeBigInt(invoice));
  } catch (error) {
    return handleApiError(error);
  }
}
