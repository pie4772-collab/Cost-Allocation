export const WORKFLOW_STEPS = [
  { step: 1, label: "① 원가 입력", path: "/costs" },
  { step: 2, label: "② 배분율", path: "/rates" },
  { step: 3, label: "③ 배분 계산", path: "/allocation" },
  { step: 4, label: "④ 절사·대사", path: "/reconciliation" },
  { step: 5, label: "⑤ 청구서", path: "/invoices" },
] as const;

export type WorkflowStep = (typeof WORKFLOW_STEPS)[number]["step"];

export function workflowStepFromStatus(status: string): WorkflowStep {
  switch (status) {
    case "DRAFT":
      return 1;
    case "COST_CONFIRMED":
      return 2;
    case "RATES_APPROVED":
      return 3;
    case "CALCULATED":
      return 4;
    case "RECONCILED":
    case "BILLING_APPROVED":
    case "CLOSED":
      return 5;
    default:
      return 1;
  }
}

export function statusAfterRollback(targetStep: WorkflowStep): string {
  switch (targetStep) {
    case 1:
      return "DRAFT";
    case 2:
      return "COST_CONFIRMED";
    case 3:
      return "RATES_APPROVED";
    case 4:
      return "CALCULATED";
    case 5:
      return "RECONCILED";
  }
}

export function describeRollbackEffects(targetStep: WorkflowStep): string[] {
  const items: string[] = [];
  if (targetStep <= 5) items.push("생성된 청구서를 삭제합니다.");
  if (targetStep <= 4) items.push("절사·대사 확정을 취소합니다.");
  if (targetStep <= 3) items.push("배분 계산 결과를 삭제합니다.");
  if (targetStep <= 2) items.push("배분율 확정을 해제해 다시 수정할 수 있게 합니다.");
  if (targetStep <= 1) items.push("원가 확정을 해제해 다시 수정할 수 있게 합니다.");
  return items;
}

export function availableRollbackTargets(
  currentStep: WorkflowStep,
  options: { invoiceCount?: number; status?: string } = {}
): WorkflowStep[] {
  if (options.status === "CLOSED") return [];
  const targets = ([1, 2, 3, 4] as const).filter((step) => step < currentStep);
  if (currentStep === 5 && (options.invoiceCount ?? 0) > 0) {
    return [...targets, 5];
  }
  return [...targets];
}

export function inferStatusFromProgress(progress: {
  reconCount: number;
  finalRunCount: number;
  approvedRateCount: number;
  confirmedCostCount: number;
}): "DRAFT" | "COST_CONFIRMED" | "RATES_APPROVED" | "CALCULATED" | "RECONCILED" {
  if (progress.reconCount > 0) return "RECONCILED";
  if (progress.finalRunCount > 0) return "CALCULATED";
  if (progress.approvedRateCount > 0) return "RATES_APPROVED";
  if (progress.confirmedCostCount > 0) return "COST_CONFIRMED";
  return "DRAFT";
}
