"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

/*
 * 관리자 화면 공통 부품. 고객 화면보다 촘촘하게(글씨 14px, 칸 높이 38px) 씁니다.
 * 폰에서는 입력칸 글씨를 16px로 둡니다. 그보다 작으면 아이폰이 입력할 때 화면을 확대합니다.
 */

export const adminInput =
  "h-9.5 w-full min-w-0 rounded-md border bg-white px-3 text-base text-ink placeholder:text-mute sm:text-sm " +
  "focus:border-ink focus:outline-none disabled:bg-surface disabled:text-mute";

/** 표 안의 입력칸. 평소에는 테두리를 숨기고, 올리거나 누를 때만 보입니다. */
export const adminCellInput =
  "h-9 w-full min-w-0 rounded-md border bg-transparent px-2 text-base text-ink placeholder:text-mute sm:text-sm " +
  "hover:border-line focus:border-ink focus:bg-white focus:outline-none disabled:text-mute";

const buttonBase =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md text-sm whitespace-nowrap " +
  "disabled:cursor-not-allowed disabled:opacity-50";

export const adminButton = {
  primary: cn(
    buttonBase,
    "bg-ink px-4 font-medium text-white hover:bg-ink-soft",
  ),
  secondary: cn(
    buttonBase,
    "border border-line bg-white px-3.5 text-ink hover:border-ink",
  ),
  icon: cn(
    buttonBase,
    "w-9 border border-line bg-white text-ink hover:border-ink",
  ),
  text: cn(buttonBase, "px-1 font-medium text-ink hover:underline"),
};

export type StatusTone = "todo" | "progress" | "done" | "alert" | "neutral";

const toneClass: Record<StatusTone, string> = {
  todo: "bg-todo-soft text-todo",
  progress: "bg-progress-soft text-progress",
  done: "bg-done-soft text-done",
  alert: "bg-alert-soft text-alert",
  neutral: "bg-surface text-sub",
};

/** 상태 표시. 색은 뜻에 따라 고릅니다: 할 일(todo), 진행 중(progress), 끝남(done), 문제(alert), 그 밖(neutral) */
export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full pl-2 pr-2.5 text-xs font-medium",
        toneClass[tone],
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

/** 안내 상자. 확인이 필요한 것은 notice, 오류는 error 입니다. */
export const adminNotice = {
  notice: "rounded-lg bg-progress-soft px-4 py-3 text-sm text-progress",
  error: "rounded-lg bg-alert-soft px-4 py-3 text-sm text-alert",
};

/** 구역 하나를 담는 흰 카드 */
export function AdminCard({
  id,
  title,
  aside,
  className,
  children,
}: {
  id?: string;
  title?: ReactNode;
  /** 제목 오른쪽에 붙는 작은 글씨나 버튼 */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-20 rounded-lg border border-line bg-white p-4 sm:p-5",
        className,
      )}
    >
      {(title || aside) && (
        <div className="mb-3.5 flex items-center justify-between gap-3">
          {title && (
            <h2 className="text-base font-semibold text-ink">{title}</h2>
          )}
          {aside && <div className="text-xs text-sub">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** 이름표·입력칸·오류를 한 묶음으로 */
export function AdminField({
  label,
  htmlFor,
  error,
  note,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  /** 오류가 없을 때만 보이는 짧은 안내 */
  note?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm text-sub">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : (
        note && <p className="text-xs text-sub">{note}</p>
      )}
    </div>
  );
}

/** 켜고 끄는 스위치 */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** 화면 읽기 프로그램이 읽을 이름 */
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-8.5 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-ink" : "bg-floorline",
      )}
    >
      <span
        className={cn(
          "absolute size-4 rounded-full bg-white shadow-sm transition-[left]",
          checked ? "left-4" : "left-0.5",
        )}
      />
    </button>
  );
}

/** 여러 값 중 하나를 고르는 붙은 버튼 */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  disabled,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-md border border-line bg-paper p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-8 rounded-md text-sm disabled:cursor-not-allowed",
            value === option.value
              ? "bg-white font-semibold text-ink shadow-sm"
              : "text-sub hover:text-ink",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** 고친 내용이 있을 때 화면 위에 뜨는 저장 막대 */
export function SaveBar({
  visible,
  message,
  tone = "default",
  saving,
  saveLabel = "저장",
  onCancel,
  cancelLabel = "취소",
}: {
  visible: boolean;
  message: string;
  /** error 면 문구를 오류처럼 보여줍니다. */
  tone?: "default" | "error";
  saving?: boolean;
  saveLabel?: string;
  onCancel: () => void;
  cancelLabel?: string;
}) {
  if (!visible) return null;
  return (
    <>
      {/* 넓은 화면은 위쪽 막대가 없어서, 저장 막대가 화면 머리를 가리지 않게 그만큼 자리를 비웁니다. */}
      <div aria-hidden className="hidden h-14 lg:block" />
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between gap-3 bg-ink px-3 text-white sm:px-6 lg:left-52">
        <p
          className={cn(
            "min-w-0 truncate text-sm",
            tone === "error" && "font-semibold text-alert-soft",
          )}
        >
          {message}
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="h-9 rounded-md border border-ink-soft px-3.5 text-sm text-white hover:border-white disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          {/* 폼의 저장(submit) 버튼입니다. 막대는 폼 안에 그려야 합니다. */}
          <button
            type="submit"
            disabled={saving}
            className="h-9 rounded-md bg-white px-4 text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60"
          >
            {saving ? "저장 중" : saveLabel}
          </button>
        </div>
      </div>
    </>
  );
}

type MenuItem = {
  label: string;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
};

/** ⋯ 버튼을 누르면 펼쳐지는 메뉴 */
export function MoreMenu({
  items,
  label = "더 보기",
}: {
  items: MenuItem[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !ref.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className={adminButton.icon}
      >
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          fill="currentColor"
          className="size-4"
        >
          <circle cx="3.5" cy="8" r="1.2" />
          <circle cx="8" cy="8" r="1.2" />
          <circle cx="12.5" cy="8" r="1.2" />
        </svg>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 top-11 z-20 w-44 rounded-lg border border-line bg-white p-1.5 shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={cn(
                "flex h-9 w-full items-center rounded-md px-2.5 text-left text-sm hover:bg-paper disabled:text-mute",
                item.danger ? "text-danger" : "text-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** 화면 머리: ← 뒤로, 제목, 상태 표시, 오른쪽 버튼 */
export function AdminPageHead({
  backHref,
  backLabel,
  title,
  badge,
  actions,
}: {
  backHref?: string;
  backLabel?: string;
  title: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
      <div className="flex min-w-0 items-center gap-2">
        {backHref && (
          <Link
            href={backHref}
            aria-label={backLabel}
            className="-ml-1.5 flex size-9 shrink-0 items-center justify-center rounded-md text-sub hover:bg-surface hover:text-ink"
          >
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="size-4"
            >
              <path
                d="M10 3.5L5.5 8l4.5 4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        )}
        <h1 className="truncate text-lg font-semibold text-ink sm:text-xl">
          {title}
        </h1>
        {badge}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}

export function AdminLinkButton({
  className,
  ...props
}: ComponentProps<typeof Link>) {
  return <Link className={cn(adminButton.secondary, className)} {...props} />;
}

/** 관리자 화면 본문 폭 */
export function AdminPage({
  wide,
  children,
}: {
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <main
      className={cn(
        "mx-auto w-full flex-1 px-3 pb-16 pt-4 sm:px-6 sm:pt-6",
        wide ? "max-w-page" : "max-w-3xl",
      )}
    >
      {children}
    </main>
  );
}

/** 주문번호·결제 키·배송지처럼 옮겨 적을 값을 복사하는 작은 버튼 */
export function CopyValueButton({ value, label }: { value: string; label: string }) {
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
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border bg-white px-2 text-xs",
        copied ? "border-done text-done" : "border-line text-sub hover:border-ink hover:text-ink",
      )}
    >
      <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-3.5">
        {copied ? (
          <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <>
            <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.25" />
            <path d="M10.5 3.5V3.25A1.25 1.25 0 009.25 2h-6A1.25 1.25 0 002 3.25v6a1.25 1.25 0 001.25 1.25h.25" />
          </>
        )}
      </svg>
      {copied ? "복사됨" : "복사"}
    </button>
  );
}

const withCommas = (digits: string) => (digits === "" ? "" : Number(digits).toLocaleString("ko-KR"));

/** 원 단위 금액 입력칸. 세 자리마다 쉼표를 찍어 보여 줍니다. */
export function PriceInput({
  id,
  value,
  disabled,
  invalid,
  onChange,
}: {
  id: string;
  value: string;
  disabled?: boolean;
  invalid?: boolean;
  onChange: (digits: string) => void;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        inputMode="numeric"
        value={withCommas(value)}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 8))}
        className={cn(adminInput, "pr-8 text-right", invalid ? "border-danger" : "border-line")}
      />
      <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-sub">
        원
      </span>
    </div>
  );
}
