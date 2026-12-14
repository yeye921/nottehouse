"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

type BottomSheetProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** 넓은 화면에서 창의 폭. 항목이 많은 신청서는 wide 를 씁니다. */
  size?: "default" | "wide";
};

/** 모바일에서는 아래에서 올라오고, 넓은 화면에서는 가운데에 뜨는 창 */
export function BottomSheet({ open, title, onClose, children, size = "default" }: BottomSheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  // 부모가 매번 새 함수를 넘겨도 열린 동안 한 번만 준비하도록 최신 함수를 따로 들고 있습니다.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center md:items-center md:p-4">
      <div aria-hidden className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "relative flex max-h-[90dvh] w-full flex-col rounded-t-xl bg-white focus:outline-none md:rounded-xl",
          size === "wide" ? "md:max-w-2xl" : "md:max-w-md",
        )}
      >
        <div className={cn("flex items-center justify-between px-5 pb-2 pt-4", size === "wide" && "md:px-8 md:pt-6")}>
          <h2 id={titleId} className="text-lg font-semibold text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="-mr-2 flex size-10 items-center justify-center rounded-full text-sub hover:bg-surface hover:text-ink"
          >
            <Icon name="close" className="size-5" />
          </button>
        </div>
        <div
          className={cn(
            "overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]",
            size === "wide" && "md:px-8 md:pb-8",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
