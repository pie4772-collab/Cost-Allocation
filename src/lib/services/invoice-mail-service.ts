import prisma from "../db";
import { createAuditLog } from "../audit";
import { getInvoiceFormData } from "./invoice-form-service";
import { buildInvoicePdf } from "../pdf/invoice-pdf";
import { buildInvoiceMail } from "../invoice-mail";
import { getMailSmtpConfig, isMailConfigured, isValidEmail, parseRecipients } from "../mail-config";
import { sendMail } from "../mail-send";
import { describeSmtpError } from "../smtp-error";

export async function sendInvoiceEmail(
  invoiceId: string,
  userId: string,
  options: { to?: string; cc?: string } = {}
) {
  const config = await getMailSmtpConfig();
  if (!config || !isMailConfigured(config)) {
    throw new Error("메일 서버가 설정되지 않았습니다. 메일 설정에서 SMTP를 저장하세요.");
  }

  const invoice = await prisma.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    include: { company: true },
  });

  const toRaw = options.to?.trim() || invoice.company.contactEmail || "";
  const to = parseRecipients(toRaw);
  if (to.length === 0) {
    throw new Error(
      `${invoice.company.nameKo}의 수신 메일 주소가 없습니다. 법인 관리에서 이메일을 등록하거나 직접 입력하세요.`
    );
  }
  const invalid = to.filter((addr) => !isValidEmail(addr));
  if (invalid.length > 0) {
    throw new Error(`올바른 메일 주소가 아닙니다: ${invalid.join(", ")}`);
  }
  const cc = options.cc ? parseRecipients(options.cc).filter(isValidEmail) : [];

  const formData = await getInvoiceFormData(invoiceId);
  const pdf = await buildInvoicePdf(formData);
  const mail = buildInvoiceMail(formData);

  try {
    await sendMail(config, {
      to,
      cc,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      attachments: [
        {
          filename: mail.filename,
          content: pdf,
          contentType: "application/pdf",
        },
      ],
    });
  } catch (error) {
    throw new Error(describeSmtpError(error, config.port));
  }

  const emailedTo = [...to, ...cc].join(", ");
  const updated = await prisma.invoice.update({
    where: { id: invoiceId },
    data: { emailedAt: new Date(), emailedTo },
    include: { company: true },
  });

  await createAuditLog({
    userId,
    action: "INVOICE_EMAIL",
    entityType: "Invoice",
    entityId: invoiceId,
    afterData: { to, cc, subject: mail.subject },
  });

  return updated;
}
