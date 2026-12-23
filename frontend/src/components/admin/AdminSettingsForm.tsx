"use client";

import { useEffect, useState, type FormEvent } from "react";
import { showToast } from "@/components/ui/Toast";
import { ApiError, getAdminSettings, updateAdminSettings } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { AdminCard, AdminField, AdminPageHead, adminButton, PriceInput, SaveBar } from "./ui";

type State = { status: "loading" } | { status: "ready" } | { status: "error"; message: string };
type Form = { shippingFee: string; threshold: string };

/** 배송비 설정 (A-12) */
export function AdminSettingsForm() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState<Form>({ shippingFee: "", threshold: "" });
  const [baseline, setBaseline] = useState<Form>({ shippingFee: "", threshold: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAdminSettings()
      .then((setting) => {
        if (cancelled) return;
        const loaded = { shippingFee: String(setting.shippingFee), threshold: String(setting.freeShippingThreshold) };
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
        <AdminPageHead title="설정" />
        {state.status === "loading" ? (
          <p role="status" className="py-16 text-center text-sm text-sub">
            불러오고 있습니다.
          </p>
        ) : (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-ink">설정을 불러오지 못했습니다.</p>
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

  const dirty = form.shippingFee !== baseline.shippingFee || form.threshold !== baseline.threshold;
  const set = (key: keyof Form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (form.shippingFee === "" || form.threshold === "") {
      setError("두 칸을 모두 입력해 주세요.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saved = await updateAdminSettings({
        shippingFee: Number(form.shippingFee),
        freeShippingThreshold: Number(form.threshold),
      });
      const next = { shippingFee: String(saved.shippingFee), threshold: String(saved.freeShippingThreshold) };
      setForm(next);
      setBaseline(next);
      showToast("저장했습니다. 장바구니와 새 주문에 바로 반영됩니다.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "저장하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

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
      <AdminPageHead title="설정" />
      <AdminCard title="배송비" aside={<span className="text-xs text-sub">이미 들어온 주문은 바뀌지 않습니다</span>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField label="기본 배송비" htmlFor="shipping-fee">
            <PriceInput
              id="shipping-fee"
              value={form.shippingFee}
              disabled={saving}
              invalid={error !== null && form.shippingFee === ""}
              onChange={(value) => set("shippingFee", value)}
            />
          </AdminField>
          <AdminField
            label="무료배송 기준"
            htmlFor="free-threshold"
            note={form.threshold ? `상품 금액 ${formatPrice(Number(form.threshold))} 이상이면 0원` : undefined}
          >
            <PriceInput
              id="free-threshold"
              value={form.threshold}
              disabled={saving}
              invalid={error !== null && form.threshold === ""}
              onChange={(value) => set("threshold", value)}
            />
          </AdminField>
        </div>
      </AdminCard>
    </form>
  );
}
