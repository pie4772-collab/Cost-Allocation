import { describe, it, expect } from "vitest";
import { overseasAddressWarning } from "../invoice-generate";

describe("overseasAddressWarning", () => {
  it("does not warn for domestic companies without an address", () => {
    expect(
      overseasAddressWarning({
        nameKo: "국내법인",
        companyType: "DOMESTIC",
        addresses: [],
      })
    ).toBeNull();
  });

  it("does not warn when overseas company has a primary address", () => {
    expect(
      overseasAddressWarning({
        nameKo: "KBI Japan",
        companyType: "OVERSEAS",
        addresses: [{ isPrimary: true, deletedAt: null }],
      })
    ).toBeNull();
  });

  it("warns when overseas company has no primary address instead of blocking others", () => {
    const warning = overseasAddressWarning({
      nameKo: "DONG KOOK MEXICO",
      companyType: "OVERSEAS",
      addresses: [],
    });
    expect(warning).toContain("DONG KOOK MEXICO");
    expect(warning).toContain("청구 주소");
  });
});
