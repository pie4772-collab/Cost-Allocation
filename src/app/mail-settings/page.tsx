"use client";

import { useEffect, useState } from "react";
import { PageHeader, LoadingState } from "@/components/ui/common";
import { apiFetch } from "@/lib/api-fetch";
import { SMTP_PRESETS } from "@/lib/mail-presets";

type MailForm = {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  hasPassword: boolean;
  configured: boolean;
};

const EMPTY: MailForm = {
  host: "",
  port: 587,
  secure: false,
  username: "",
  password: "",
  fromName: "KBI동양철관 주식회사",
  fromEmail: "",
  hasPassword: false,
  configured: false,
};

export default function MailSettingsPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [form, setForm] = useState<MailForm>(EMPTY);
  const [preset, setPreset] = useState("custom");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testTo, setTestTo] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    fetch("/api/mail-settings", { credentials: "include" })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error ?? "설정을 불러오지 못했습니다.");
        setForm({
          ...EMPTY,
          ...data,
          password: data.hasPassword ? "********" : "",
        });
        const match = SMTP_PRESETS.find(
          (p) => p.id !== "custom" && p.host === data.host && p.port === data.port
        );
        setPreset(match?.id ?? "custom");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "설정을 불러오지 못했습니다."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((me) => {
        const isAdmin = Array.isArray(me?.roles) && me.roles.includes("Admin");
        setAllowed(isAdmin);
        if (isAdmin) {
          setTestTo(typeof me?.email === "string" ? me.email : "");
          load();
        } else setLoading(false);
      })
      .catch(() => {
        setAllowed(false);
        setLoading(false);
      });
  }, []);

  const applyPreset = (id: string) => {
    setPreset(id);
    const p = SMTP_PRESETS.find((x) => x.id === id);
    if (!p || p.id === "custom") return;
    setForm((prev) => ({
      ...prev,
      host: p.host,
      port: p.port,
      secure: p.secure,
    }));
  };

  const save = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await apiFetch("/api/mail-settings", {
        method: "PUT",
        body: JSON.stringify({
          host: form.host,
          port: Number(form.port),
          secure: form.secure,
          username: form.username,
          password: form.password,
          fromName: form.fromName,
          fromEmail: form.fromEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "저장 실패");
      setForm((prev) => ({
        ...prev,
        ...data,
        password: data.hasPassword ? "********" : "",
      }));
      setMessage("메일 서버 설정을 저장했습니다.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장 실패");
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    if (!testTo.trim()) {
      setError("테스트 수신 메일을 입력하세요.");
      return;
    }
    setTesting(true);
    setError("");
    setMessage("");
    try {
      const res = await apiFetch("/api/mail-settings/test", {
        method: "POST",
        body: JSON.stringify({ to: testTo.trim() }),
        signal: AbortSignal.timeout(25_000),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "테스트 발송 실패");
      setMessage(`${testTo} 로 테스트 메일을 보냈습니다.`);
    } catch (e) {
      const timedOut =
        e instanceof Error &&
        (e.name === "TimeoutError" || e.name === "AbortError");
      setError(
        timedOut
          ? "SMTP 서버 응답이 없습니다. 클라우드에서는 25번 포트가 막혀 있는 경우가 많습니다. 메일플러그 권장값(smtp.mailplug.co.kr / 465 / SSL)으로 저장한 뒤 다시 시도하세요."
          : e instanceof Error
            ? e.message
            : "테스트 발송 실패"
      );
    } finally {
      setTesting(false);
    }
  };

  if (allowed === false) {
    return (
      <div className="card text-red-700">관리자만 메일 서버를 설정할 수 있습니다.</div>
    );
  }

  if (loading || allowed === null) return <LoadingState />;

  return (
    <>
      <PageHeader
        title="메일 서버 설정"
        description="SMTP 서버를 등록하면 청구서를 PDF 첨부로 발송할 수 있습니다"
        actions={
          <button className="btn-primary" onClick={save} disabled={saving}>
            {saving ? "저장 중..." : "저장"}
          </button>
        }
      />

      {error && (
        <div className="mb-4 card border-red-300 bg-red-50 text-red-700 text-sm">{error}</div>
      )}
      {message && (
        <div className="mb-4 card border-green-300 bg-green-50 text-green-800 text-sm">
          {message}
        </div>
      )}

      <div className="card space-y-4 max-w-2xl">
        <label className="block text-sm">
          <span className="text-xs text-navy-600">메일 서비스</span>
          <select
            className="input mt-1 w-full"
            value={preset}
            onChange={(e) => applyPreset(e.target.value)}
          >
            {SMTP_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        {form.port === 25 && (
          <div className="card border-orange-300 bg-orange-50 text-orange-900 text-sm space-y-2">
            <p>
              포트 25는 클라우드 서버에서 발신이 차단되는 경우가 많습니다. 메일플러그 공식
              설정은 <strong>smtp.mailplug.co.kr / 465 / SSL 사용</strong>입니다. 비밀번호는
              메일플러그 <strong>앱 비밀번호</strong>가 필요할 수 있습니다.
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setPreset("mailplug");
                setForm((p) => ({
                  ...p,
                  host: "smtp.mailplug.co.kr",
                  port: 465,
                  secure: true,
                }));
              }}
            >
              메일플러그 권장값 적용
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block text-sm sm:col-span-2">
            <span className="text-xs text-navy-600">SMTP 서버</span>
            <input
              className="input mt-1 w-full"
              value={form.host}
              onChange={(e) => setForm((p) => ({ ...p, host: e.target.value }))}
              placeholder="smtp.gmail.com"
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs text-navy-600">포트</span>
            <input
              type="number"
              className="input mt-1 w-full"
              value={form.port}
              onChange={(e) => setForm((p) => ({ ...p, port: Number(e.target.value) }))}
            />
          </label>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.secure}
            onChange={(e) => setForm((p) => ({ ...p, secure: e.target.checked }))}
          />
          SSL 사용 (포트 465)
        </label>

        <label className="block text-sm">
          <span className="text-xs text-navy-600">SMTP 계정 (아이디)</span>
          <input
            className="input mt-1 w-full"
            value={form.username}
            onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
            placeholder="user@kbigrp.com"
            autoComplete="off"
          />
        </label>
        <label className="block text-sm">
          <span className="text-xs text-navy-600">SMTP 비밀번호</span>
          <input
            type="password"
            className="input mt-1 w-full"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            placeholder={form.hasPassword ? "변경할 때만 입력" : "앱 비밀번호 권장"}
            autoComplete="new-password"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-xs text-navy-600">발신자 이름</span>
            <input
              className="input mt-1 w-full"
              value={form.fromName}
              onChange={(e) => setForm((p) => ({ ...p, fromName: e.target.value }))}
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs text-navy-600">발신 메일</span>
            <input
              type="email"
              className="input mt-1 w-full"
              value={form.fromEmail}
              onChange={(e) => setForm((p) => ({ ...p, fromEmail: e.target.value }))}
              placeholder="billing@kbigrp.com"
            />
          </label>
        </div>

        <p className="text-xs text-navy-500">
          Gmail·메일플러그는 일반 비밀번호 대신 앱 비밀번호를 사용하세요. 저장 후 테스트
          메일로 연결을 확인합니다.
        </p>
      </div>

      <div className="card mt-4 max-w-2xl flex flex-wrap gap-3 items-end">
        <label className="block text-sm flex-1 min-w-[200px]">
          <span className="text-xs text-navy-600">테스트 수신 메일</span>
          <input
            type="email"
            className="input mt-1 w-full"
            value={testTo}
            onChange={(e) => setTestTo(e.target.value)}
          />
        </label>
        <button className="btn-secondary" onClick={sendTest} disabled={testing || saving}>
          {testing ? "발송 중..." : "테스트 메일 보내기"}
        </button>
      </div>
    </>
  );
}
