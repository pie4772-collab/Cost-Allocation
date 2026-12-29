"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-fetch";
import { projectHref } from "@/lib/use-project-id";
import { useProjectContext } from "@/lib/project-context";
import type { WorkflowStep } from "@/lib/project-workflow";

interface RollbackTarget {
  step: WorkflowStep;
  label: string;
  path: string;
  effects: string[];
}

interface RollbackPreview {
  currentStatus: string;
  currentStep: WorkflowStep;
  closed: boolean;
  runCount: number;
  reconCount: number;
  invoiceCount: number;
  issuedCount: number;
  issuedNumbers: string[];
  targets: RollbackTarget[];
}

export function ProjectRollbackControls() {
  const router = useRouter();
  const { selectedProject, refreshSelectedProject } = useProjectContext();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<RollbackPreview | null>(null);
  const [targetStep, setTargetStep] = useState<WorkflowStep | null>(null);
  const [allowIssued, setAllowIssued] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const projectId = selectedProject?.id;

  useEffect(() => {
    setOpen(false);
    setPreview(null);
    setTargetStep(null);
    setAllowIssued(false);
    setError("");
  }, [projectId, selectedProject?.status]);

  if (!selectedProject || selectedProject.status === "CLOSED" || selectedProject.status === "DRAFT") {
    return null;
  }

  const loadPreview = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/allocation-projects/${projectId}/rollback`,
        { credentials: "include" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "되돌릴 수 있는 단계를 불러오지 못했습니다.");
      setPreview(data);
      setTargetStep(data.targets[0]?.step ?? null);
      setOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "불러오기 실패");
      setOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    if (!preview || targetStep == null) return;
    if (preview.issuedCount > 0 && !allowIssued) {
      setError("발행된 청구서가 있습니다. 삭제에 동의한 뒤 되돌리세요.");
      return;
    }
    const target = preview.targets.find((t) => t.step === targetStep);
    if (!target) return;
    if (
      !confirm(
        `${target.label} 단계부터 다시 수정합니다.\n이후 완료 단계의 결과가 삭제됩니다. 계속할까요?`
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await apiFetch(`/api/allocation-projects/${projectId}/rollback`, {
        method: "POST",
        body: JSON.stringify({ targetStep, allowIssued }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error((d as { error?: string }).error ?? "되돌리기 실패");
      }
      await refreshSelectedProject(projectId);
      setOpen(false);
      router.push(projectHref(target.path, projectId ?? null));
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "되돌리기 실패");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full">
      <div className="flex justify-end">
        <button
          type="button"
          className="text-xs text-navy-600 hover:underline"
          onClick={() => (open ? setOpen(false) : loadPreview())}
          disabled={loading || saving}
        >
          {loading ? "확인 중..." : open ? "닫기" : "단계 되돌리기"}
        </button>
      </div>

      {open && (
        <div className="mt-3 pt-3 border-t border-navy-200">
          <p className="text-xs text-navy-600 mb-2">
            대사부터 한 단계씩 취소하지 않고, 수정할 단계로 바로 되돌립니다.
          </p>
          {error && (
            <div className="mb-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded px-2 py-1">
              {error}
            </div>
          )}
          {preview && preview.targets.length === 0 && (
            <p className="text-xs text-navy-500">아직 되돌릴 완료 단계가 없습니다.</p>
          )}
          {preview && preview.targets.length > 0 && (
            <>
              <div className="space-y-2">
                {preview.targets.map((target) => (
                  <label
                    key={target.step}
                    className={`block rounded border px-3 py-2 cursor-pointer ${
                      targetStep === target.step
                        ? "border-navy-700 bg-white"
                        : "border-navy-200 bg-white/70"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="rollback-target"
                        checked={targetStep === target.step}
                        onChange={() => setTargetStep(target.step)}
                      />
                      <span className="text-sm font-medium text-navy-900">
                        {target.label}부터 다시 수정
                      </span>
                    </div>
                    <ul className="mt-1 ml-6 text-[11px] text-navy-500 list-disc">
                      {target.effects.map((effect) => (
                        <li key={effect}>{effect}</li>
                      ))}
                    </ul>
                  </label>
                ))}
              </div>
              {preview.issuedCount > 0 && (
                <label className="mt-3 flex items-start gap-2 text-xs text-red-800">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={allowIssued}
                    onChange={(e) => setAllowIssued(e.target.checked)}
                  />
                  <span>
                    발행된 청구서 {preview.issuedCount}건도 삭제합니다
                    {preview.issuedNumbers.length > 0
                      ? ` (${preview.issuedNumbers.slice(0, 5).join(", ")}${
                          preview.issuedNumbers.length > 5 ? " 외" : ""
                        })`
                      : ""}
                  </span>
                </label>
              )}
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  className="btn-primary text-xs"
                  onClick={submit}
                  disabled={saving || targetStep == null}
                >
                  {saving ? "처리 중..." : "선택한 단계로 되돌리기"}
                </button>
                <button
                  type="button"
                  className="btn-secondary text-xs"
                  onClick={() => setOpen(false)}
                >
                  취소
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
