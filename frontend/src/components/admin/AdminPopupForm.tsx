"use client";

import { useEffect, useState, type FormEvent } from "react";
import { showToast } from "@/components/ui/Toast";
import { ApiError, getAdminPopup, updateAdminPopup } from "@/lib/api";
import { cn } from "@/lib/cn";
import { ImageListEditor } from "./ImageListEditor";
import { AdminCard, AdminField, AdminPageHead, adminButton, adminInput, SaveBar, Switch } from "./ui";

type State = { status: "loading" } | { status: "ready" } | { status: "error"; message: string };
type Form = { enabled: boolean; imageUrl: string | null; linkUrl: string };

const EMPTY: Form = { enabled: false, imageUrl: null, linkUrl: "" };

/** 첫 화면 팝업 관리 (A-16) */
export function AdminPopupForm() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [baseline, setBaseline] = useState<Form>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAdminPopup()
      .then((popup) => {
        if (cancelled) return;
        const loaded = { enabled: popup.enabled, imageUrl: popup.imageUrl, linkUrl: popup.linkUrl ?? "" };
        setForm(loaded);
        setBaseline(loaded);
        setState({ status: "ready" });
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setState({ status: "error", message: caught instanceof ApiError ? caught.message : "잠시 후 다시 시도해 주세요." });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (state.status !== "ready") {
    return (
      <>
        <AdminPageHead title="팝업" />
        {state.status === "loading" ? (
          <p role="status" className="py-16 text-center text-sm text-sub">
            불러오고 있습니다.
          </p>
        ) : (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-ink">팝업 설정을 불러오지 못했습니다.</p>
            <p className="text-xs text-sub">{state.message}</p>
            <button
              type="button"
              className={adminButton.secondary}
              onClick={() => {
                setState({ status: "loading" });
                setAttempt((value) => value + 1);
              }}
            >
              다시 시도
            </button>
          </div>
        )}
      </>
    );
  }

  const dirty = JSON.stringify(form) !== JSON.stringify(baseline);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (form.enabled && !form.imageUrl) {
      setError("팝업 그림을 올려야 켤 수 있습니다.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saved = await updateAdminPopup({
        enabled: form.enabled,
        imageUrl: form.imageUrl,
        linkUrl: form.linkUrl.trim() || null,
      });
      const next = { enabled: saved.enabled, imageUrl: saved.imageUrl, linkUrl: saved.linkUrl ?? "" };
      setForm(next);
      setBaseline(next);
      showToast(saved.enabled ? "저장했습니다. 첫 화면에 바로 뜹니다." : "저장했습니다. 팝업은 꺼져 있습니다.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "저장하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  const imageMissing = error !== null && form.enabled && !form.imageUrl;

  return (
    <form noValidate onSubmit={handleSubmit}>
      <SaveBar
        visible={dirty}
        message={error ?? "저장하지 않은 변경 사항이 있습니다."}
        tone={error ? "error" : "default"}
        saving={saving}
        onCancel={() => {
          setForm(baseline);
          setError(null);
        }}
      />
      <AdminPageHead title="팝업" />
      <div className="flex flex-col gap-4">
        <AdminCard>
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">첫 화면에 팝업 띄우기</p>
              <p className="mt-0.5 text-xs text-sub">PC 첫 화면 왼쪽 위에 뜹니다. 폰에서는 뜨지 않습니다.</p>
            </div>
            <Switch
              label="첫 화면에 팝업 띄우기"
              checked={form.enabled}
              disabled={saving}
              onChange={(checked) => set("enabled", checked)}
            />
          </div>
        </AdminCard>

        <AdminCard title="그림" aside={<span className="text-xs text-sub">한 장 · 가로 880px 이상</span>}>
          <ImageListEditor
            id="popup-image"
            label="팝업 그림"
            paths={form.imageUrl ? [form.imageUrl] : []}
            max={1}
            disabled={saving}
            error={imageMissing ? "팝업 그림을 올려야 켤 수 있습니다." : undefined}
            onChange={(paths) => set("imageUrl", paths[0] ?? null)}
          />
        </AdminCard>

        <AdminCard title="링크">
          <AdminField
            label="누르면 갈 주소 (선택)"
            htmlFor="popup-link"
            note="사이트 안은 /로, 다른 사이트는 https://로 시작합니다. 다른 사이트는 새 창으로 열립니다."
          >
            <input
              id="popup-link"
              value={form.linkUrl}
              disabled={saving}
              placeholder="/products/9001"
              onChange={(event) => set("linkUrl", event.target.value)}
              className={cn(adminInput, "border-line")}
            />
          </AdminField>
        </AdminCard>
      </div>
    </form>
  );
}
