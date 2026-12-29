import { formatAmount } from "./utils";
import { INVOICE_BILLER, type InvoiceFormData } from "./invoice-form-config";

export function buildInvoiceMail(data: InvoiceFormData): {
  subject: string;
  text: string;
  html: string;
  filename: string;
} {
  const isOverseas = data.invoiceType === "OVERSEAS";
  const billTo = isOverseas ? data.billToNameEn || data.billToName : data.billToName;
  const amount = formatAmount(data.totalAmount);
  const filename = `invoice-${data.id.slice(-8)}.pdf`;

  if (isOverseas) {
    const subject = `[KBI Shared Cost] Invoice for ${data.periodDisplay} — ${billTo}`;
    const text = [
      `Dear ${billTo},`,
      "",
      "Please find attached the KBI Group shared-cost invoice.",
      "",
      `Period: ${data.periodDisplay}`,
      `Amount: KRW ${amount}`,
      data.invoiceNumber ? `Invoice No.: ${data.invoiceNumber}` : "",
      "",
      "Regards,",
      INVOICE_BILLER.name,
      INVOICE_BILLER.phone,
    ]
      .filter(Boolean)
      .join("\n");
    const html = `
      <p>Dear ${escapeHtml(billTo)},</p>
      <p>Please find attached the KBI Group shared-cost invoice.</p>
      <table style="border-collapse:collapse">
        <tr><td style="padding:4px 12px 4px 0;color:#627d98">Period</td><td>${escapeHtml(data.periodDisplay)}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#627d98">Amount</td><td>KRW ${escapeHtml(amount)}</td></tr>
        ${data.invoiceNumber ? `<tr><td style="padding:4px 12px 4px 0;color:#627d98">Invoice No.</td><td>${escapeHtml(data.invoiceNumber)}</td></tr>` : ""}
      </table>
      <p>Regards,<br/>${escapeHtml(INVOICE_BILLER.name)}<br/>${escapeHtml(INVOICE_BILLER.phone)}</p>
    `;
    return { subject, text, html, filename };
  }

  const subject = `[KBI 공동비용] ${data.periodDisplay} 청구서 — ${billTo}`;
  const text = [
    `${billTo} 담당자님께,`,
    "",
    "KBI 그룹 공동비용 청구서를 송부드립니다. 첨부 PDF를 확인해 주시기 바랍니다.",
    "",
    `청구기간: ${data.periodDisplay}`,
    `청구금액: ${amount}원`,
    data.invoiceNumber ? `청구번호: ${data.invoiceNumber}` : "",
    "",
    INVOICE_FOOTER,
    "",
    INVOICE_BILLER.name,
    INVOICE_BILLER.address,
    INVOICE_BILLER.phone,
  ]
    .filter(Boolean)
    .join("\n");
  const html = `
    <p>${escapeHtml(billTo)} 담당자님께,</p>
    <p>KBI 그룹 공동비용 청구서를 송부드립니다. 첨부 PDF를 확인해 주시기 바랍니다.</p>
    <table style="border-collapse:collapse">
      <tr><td style="padding:4px 12px 4px 0;color:#627d98">청구기간</td><td>${escapeHtml(data.periodDisplay)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#627d98">청구금액</td><td>${escapeHtml(amount)}원</td></tr>
      ${data.invoiceNumber ? `<tr><td style="padding:4px 12px 4px 0;color:#627d98">청구번호</td><td>${escapeHtml(data.invoiceNumber)}</td></tr>` : ""}
    </table>
    <p style="color:#486581;font-size:13px">${escapeHtml(INVOICE_FOOTER)}</p>
    <p>${escapeHtml(INVOICE_BILLER.name)}<br/>${escapeHtml(INVOICE_BILLER.address)}<br/>${escapeHtml(INVOICE_BILLER.phone)}</p>
  `;
  return { subject, text, html, filename };
}

const INVOICE_FOOTER =
  "※ 상기 금액을 청구하오니 기한 내 입금하여 주시기 바랍니다.";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
