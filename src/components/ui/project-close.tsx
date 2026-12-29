"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { useProjectContext } from "@/lib/project-context";

export function ProjectCloseControls() {
  const { selectedProject, refreshSelectedProject } = useProjectContext();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!selectedProject) return null;

  const closed = selectedProject.status === "CLOSED";

  const run = async () => {
    const action = closed ? "unclose" : "close";
    const ok = confirm(
      closed
        ? "마감을 해제하면 현재 진행 상태부터 다시 수정할 수 있습니다. 해제할까요?"
        : "프로젝트를 마감하면 원가·배분·청구를 수정할 수 없습니다. 마감할까요?"
    );
    if (!ok) return;

    setSaving(true);
    setError("");
    try {
      const res = await apiFetch(`/api/allocation-projects/${selectedProject.id}/close`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error((d as { error?: string }).error ?? "처리 실패");
      }
      await refreshSelectedProject(selectedProject.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "처리 실패");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        className="text-xs text-navy-600 hover:underline disabled:opacity-50"
        onClick={run}
        disabled={saving}
      >
        {saving ? "처리 중..." : closed ? "마감 해제" : "마감"}
      </button>
      {error && <span className="text-[11px] text-red-700">{error}</span>}
    </div>
  );
}
