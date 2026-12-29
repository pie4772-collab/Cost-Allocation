import { describe, it, expect } from "vitest";
import { buildInvoiceMail } from "../invoice-mail";
import { parseRecipients, isValidEmail } from "../mail-config";
import type { InvoiceFormData } from "../invoice-form-config";

const sample: InvoiceFormData = {
  id: "inv1",
  invoiceNumber: "INV-001",
  invoiceType: "DOMESTIC",
  status: "ISSUED",
  title: "KBI 그룹 공동비용 청구서",
  biller: {
    name: "KBI동양철관 주식회사",
    address: "충청남도 천안시",
    phone: "02-6903-0236",
  },
  billToName: "케이비아이건설",
  billToNameEn: null,
  periodDisplay: "2026년 상반기 (1월~6월)",
  issueDateDisplay: "2026년 8월 28일",
  allocationRatePercent: 1.2,
  lines: [],
  subtotal: "1000000",
  markupAmount: "0",
  totalAmount: "1000000",
  runId: "run1",
};

describe("buildInvoiceMail", () => {
  it("builds a Korean subject and body for domestic invoices", () => {
    const mail = buildInvoiceMail(sample);
    expect(mail.subject).toContain("KBI 공동비용");
    expect(mail.subject).toContain("케이비아이건설");
    expect(mail.text).toContain("1,000,000원");
    expect(mail.html).toContain("청구기간");
    expect(mail.filename).toMatch(/\.pdf$/);
  });

  it("builds an English subject for overseas invoices", () => {
    const mail = buildInvoiceMail({
      ...sample,
      invoiceType: "OVERSEAS",
      billToNameEn: "KBI Construction",
    });
    expect(mail.subject).toContain("Shared Cost");
    expect(mail.text).toContain("KRW");
  });
});

describe("parseRecipients", () => {
  it("splits comma and semicolon lists", () => {
    expect(parseRecipients("a@kbi.com; b@kbi.com,c@kbi.com")).toEqual([
      "a@kbi.com",
      "b@kbi.com",
      "c@kbi.com",
    ]);
  });

  it("validates email shape", () => {
    expect(isValidEmail("billing@kbigrp.com")).toBe(true);
    expect(isValidEmail("not-an-email")).toBe(false);
  });
});

describe("describeSmtpError", () => {
  it("explains blocked port 25 timeouts", async () => {
    const { describeSmtpError } = await import("../smtp-error");
    const message = describeSmtpError(new Error("Connection timeout"), 25);
    expect(message).toContain("25번");
    expect(message).toContain("465");
  });
});
