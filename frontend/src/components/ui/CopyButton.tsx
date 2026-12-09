"use client";

import { useEffect, useState } from "react";

/** 주문번호·송장번호처럼 옮겨 적을 값을 복사하는 작은 버튼 */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      aria-label={`${label} 복사`}
      onClick={() => {
        navigator.clipboard?.writeText(value).then(
          () => setCopied(true),
          () => undefined,
        );
      }}
      className="shrink-0 text-xs text-point underline underline-offset-2 hover:text-point-strong"
    >
      <span aria-live="polite">{copied ? "복사됨" : "복사"}</span>
    </button>
  );
}
