"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { StateMessage } from "@/components/ui/StateMessage";
import { ApiError, getAdminSettings, updateAdminSettings } from "@/lib/api";
import { formatPrice } from "@/lib/format";

type State = { status: "loading" } | { status: "ready" } | { status: "error"; message: string };

const digitsOnly = (value: string) => value.replace(/\D/g, "");

/** 배송비 설정 (A-12) */
export function AdminSettingsForm() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [shippingFee, setShippingFee] = useState("");
  const [threshold, setThreshold] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAdminSettings()
      .then((setting) => {
        if (cancelled) return;
        setShippingFee(String(setting.shippingFee));
        setThreshold(String(setting.freeShippingThreshold));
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

  if (state.status === "loading") {
    return (
      <p role="status" className="py-16 text-center text-sm text-sub">
        설정을 불러오고 있습니다.
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <StateMessage
        title="설정을 불러오지 못했습니다."
        description={state.message}
        action={
          <Button
            variant="secondary"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </Button>
        }
      />
    );
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (shippingFee === "" || threshold === "") {
      setError("두 칸을 모두 입력해 주세요.");
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await updateAdminSettings({
        shippingFee: Number(shippingFee),
        freeShippingThreshold: Number(threshold),
      });
      setShippingFee(String(saved.shippingFee));
      setThreshold(String(saved.freeShippingThreshold));
      setNotice("저장했습니다. 장바구니와 새 주문에 바로 반영됩니다.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "저장하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <h1 className="text-lg font-semibold text-ink">설정</h1>
      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-ink">배송비</h2>
        <Input
          label="기본 배송비 (원)"
          inputMode="numeric"
          value={shippingFee}
          disabled={saving}
          hint={shippingFee ? formatPrice(Number(shippingFee)) : undefined}
          onChange={(event) => {
            setShippingFee(digitsOnly(event.target.value));
            setNotice(null);
          }}
        />
        <Input
          label="무료배송 기준 금액 (원)"
          inputMode="numeric"
          value={threshold}
          disabled={saving}
          hint={threshold ? `상품 금액이 ${formatPrice(Number(threshold))} 이상이면 배송비 0원` : undefined}
          onChange={(event) => {
            setThreshold(digitsOnly(event.target.value));
            setNotice(null);
          }}
        />
        <p className="text-xs text-sub">이미 들어온 주문의 배송비는 바뀌지 않습니다.</p>
      </section>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-point-strong">
          {notice}
        </p>
      )}
      <div>
        <Button type="submit" disabled={saving}>
          {saving ? "저장하고 있습니다" : "저장"}
        </Button>
      </div>
    </form>
  );
}
