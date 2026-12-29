import { describe, it, expect } from "vitest";
import { companySchema, companyUpdateSchema } from "../validations";

const base = { code: "kbi-99", nameKo: "테스트 법인", companyType: "DOMESTIC" as const };

describe("company contact fields", () => {
  it("trims contact name and title", () => {
    const parsed = companySchema.parse({
      ...base,
      contactName: " 홍길동 ",
      contactTitle: "과장 ",
    });
    expect(parsed.contactName).toBe("홍길동");
    expect(parsed.contactTitle).toBe("과장");
  });

  it("clears empty values and leaves omitted values untouched", () => {
    const cleared = companyUpdateSchema.parse({ contactName: "", contactTitle: "  " });
    expect(cleared.contactName).toBeNull();
    expect(cleared.contactTitle).toBeNull();

    const omitted = companyUpdateSchema.parse({ nameKo: "수정 법인" });
    expect(omitted.contactName).toBeUndefined();
    expect(omitted.contactTitle).toBeUndefined();
  });
});
