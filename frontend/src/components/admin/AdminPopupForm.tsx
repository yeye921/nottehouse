"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { StateMessage } from "@/components/ui/StateMessage";
import { ApiError, getAdminPopup, updateAdminPopup } from "@/lib/api";
import { ImageListEditor } from "./ImageListEditor";

type State = { status: "loading" } | { status: "ready" } | { status: "error"; message: string };

/** 첫 화면 팝업 관리 (A-16) */
export function AdminPopupForm() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [enabled, setEnabled] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAdminPopup()
      .then((popup) => {
        if (cancelled) return;
        setEnabled(popup.enabled);
        setImageUrl(popup.imageUrl);
        setLinkUrl(popup.linkUrl ?? "");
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
        팝업 설정을 불러오고 있습니다.
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <StateMessage
        title="팝업 설정을 불러오지 못했습니다."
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

  const changed = () => {
    setNotice(null);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (enabled && !imageUrl) {
      setError("팝업 그림을 올려야 켤 수 있습니다.");
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await updateAdminPopup({ enabled, imageUrl, linkUrl: linkUrl.trim() || null });
      setEnabled(saved.enabled);
      setImageUrl(saved.imageUrl);
      setLinkUrl(saved.linkUrl ?? "");
      setNotice(saved.enabled ? "저장했습니다. 첫 화면에 바로 뜹니다." : "저장했습니다. 지금은 팝업이 꺼져 있습니다.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "저장하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <h1 className="text-lg font-semibold text-ink">팝업</h1>
      <p className="text-sm text-sub">
        PC에서 첫 화면에 들어오면 왼쪽 위에 뜹니다. 폰에서는 뜨지 않습니다.
      </p>
      <Checkbox
        label="첫 화면에 팝업 띄우기"
        checked={enabled}
        disabled={saving}
        onChange={(event) => {
          setEnabled(event.target.checked);
          changed();
        }}
      />
      <ImageListEditor
        label="팝업 그림"
        hint="한 장. 폭 440px로 보여서, 가로 880px 이상인 그림이 선명합니다. JPG, PNG, WebP, 5MB까지."
        paths={imageUrl ? [imageUrl] : []}
        max={1}
        disabled={saving}
        onChange={(paths) => {
          setImageUrl(paths[0] ?? null);
          changed();
        }}
      />
      <Input
        label="누르면 갈 주소 (선택)"
        placeholder="/products/9001"
        value={linkUrl}
        disabled={saving}
        hint="사이트 안 주소는 /로 시작하게, 다른 사이트는 https://로 시작하게 입력합니다. 다른 사이트는 새 창으로 열립니다."
        onChange={(event) => {
          setLinkUrl(event.target.value);
          changed();
        }}
      />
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
