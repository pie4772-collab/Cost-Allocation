import { describe, it, expect } from "vitest";
import {
  availableRollbackTargets,
  describeRollbackEffects,
  inferStatusFromProgress,
  statusAfterRollback,
  workflowStepFromStatus,
} from "../project-workflow";

describe("inferStatusFromProgress", () => {
  it("restores the furthest completed stage from remaining data", () => {
    expect(
      inferStatusFromProgress({
        reconCount: 1,
        finalRunCount: 1,
        approvedRateCount: 1,
        confirmedCostCount: 10,
      })
    ).toBe("RECONCILED");
    expect(
      inferStatusFromProgress({
        reconCount: 0,
        finalRunCount: 1,
        approvedRateCount: 1,
        confirmedCostCount: 10,
      })
    ).toBe("CALCULATED");
    expect(
      inferStatusFromProgress({
        reconCount: 0,
        finalRunCount: 0,
        approvedRateCount: 0,
        confirmedCostCount: 0,
      })
    ).toBe("DRAFT");
  });
});

describe("workflowStepFromStatus", () => {
  it("maps project statuses onto the five process steps", () => {
    expect(workflowStepFromStatus("DRAFT")).toBe(1);
    expect(workflowStepFromStatus("COST_CONFIRMED")).toBe(2);
    expect(workflowStepFromStatus("RATES_APPROVED")).toBe(3);
    expect(workflowStepFromStatus("CALCULATED")).toBe(4);
    expect(workflowStepFromStatus("RECONCILED")).toBe(5);
    expect(workflowStepFromStatus("BILLING_APPROVED")).toBe(5);
  });
});

describe("availableRollbackTargets", () => {
  it("lets a reconciled project jump to any earlier step", () => {
    expect(availableRollbackTargets(5, { invoiceCount: 0 })).toEqual([1, 2, 3, 4]);
  });

  it("adds invoice regeneration when invoices exist", () => {
    expect(availableRollbackTargets(5, { invoiceCount: 3 })).toEqual([1, 2, 3, 4, 5]);
  });

  it("blocks closed projects", () => {
    expect(availableRollbackTargets(5, { status: "CLOSED", invoiceCount: 2 })).toEqual([]);
  });

  it("from calculated, skips reconciliation and invoices", () => {
    expect(availableRollbackTargets(4)).toEqual([1, 2, 3]);
  });
});

describe("statusAfterRollback", () => {
  it("unlocks the chosen step", () => {
    expect(statusAfterRollback(1)).toBe("DRAFT");
    expect(statusAfterRollback(2)).toBe("COST_CONFIRMED");
    expect(statusAfterRollback(3)).toBe("RATES_APPROVED");
    expect(statusAfterRollback(4)).toBe("CALCULATED");
  });
});

describe("describeRollbackEffects", () => {
  it("lists downstream work that will be cleared", () => {
    const toCosts = describeRollbackEffects(1);
    expect(toCosts.some((t) => t.includes("원가"))).toBe(true);
    expect(toCosts.some((t) => t.includes("배분율"))).toBe(true);
    expect(toCosts.some((t) => t.includes("배분 계산"))).toBe(true);
    expect(toCosts.some((t) => t.includes("절사"))).toBe(true);
  });
});
