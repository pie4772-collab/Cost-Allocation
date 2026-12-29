import { NextRequest } from "next/server";
import prisma from "@/lib/db";
import { getSessionUser, requireRole } from "@/lib/auth";
import { jsonOk, handleApiError } from "@/lib/api-utils";
import { sendInvoiceEmail } from "@/lib/services/invoice-mail-service";
import { z } from "zod";

const batchSchema = z.object({
  projectId: z.string().optional(),
  invoiceIds: z.array(z.string()).optional(),
  cc: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser(request);
    if (!user) return handleApiError(new Error("FORBIDDEN"));
    requireRole(user, "BillingManager", "Approver");

    const body = batchSchema.parse(await request.json());
    let ids = body.invoiceIds ?? [];
    if (ids.length === 0 && body.projectId) {
      const invoices = await prisma.invoice.findMany({
        where: {
          run: { projectId: body.projectId },
          company: { contactEmail: { not: null } },
        },
        select: { id: true, company: { select: { contactEmail: true } } },
      });
      ids = invoices
        .filter((i) => i.company.contactEmail?.trim())
        .map((i) => i.id);
    }
    if (ids.length === 0) {
      throw new Error("발송할 청구서가 없습니다. 법인 이메일이 등록된 건만 일괄 발송됩니다.");
    }

    const results: Array<{ id: string; ok: boolean; error?: string }> = [];
    for (const id of ids) {
      try {
        await sendInvoiceEmail(id, user.id, { cc: body.cc });
        results.push({ id, ok: true });
      } catch (error) {
        results.push({
          id,
          ok: false,
          error: error instanceof Error ? error.message : "발송 실패",
        });
      }
    }

    return jsonOk({
      total: results.length,
      sent: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
      results,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
