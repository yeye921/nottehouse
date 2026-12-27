"use client";

import { Check, ChevronLeft, Copy, LoaderCircle, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "cn";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/shadcn/alert-dialog";
import { Button, buttonVariants } from "@/components/shadcn/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/shadcn/dropdown-menu";
import { Label } from "@/components/shadcn/label";
import { Switch as ShadcnSwitch } from "@/components/shadcn/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/shadcn/toggle-group";

/*
 * 관리자 화면 공통 부품. shadcn/ui 부품(components/shadcn) 위에 관리자 화면에서 쓰는 모양을 정해 둡니다.
 * 폰에서는 입력칸 글씨를 16px로 둡니다. 그보다 작으면 아이폰이 입력할 때 화면을 확대합니다.
 */

/** 입력칸 모양. 테두리 색(border-line, 오류면 border-danger)은 쓰는 곳에서 붙입니다. */
export const adminInput =
  "h-9 w-full min-w-0 rounded-md border bg-white px-3 text-base text-ink shadow-xs outline-none transition-[color,box-shadow] " +
  "placeholder:text-mute sm:text-sm focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 " +
  "disabled:cursor-not-allowed disabled:bg-surface disabled:text-mute";

/** 표 안의 입력칸. 평소에는 테두리를 숨기고, 올리거나 누를 때만 보입니다. */
export const adminCellInput =
  "h-9 w-full min-w-0 rounded-md border border-transparent bg-transparent px-2 text-base text-ink outline-none placeholder:text-mute sm:text-sm " +
  "hover:border-line focus-visible:border-ring focus-visible:bg-white focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:text-mute";

export const adminButton = {
  primary: buttonVariants(),
  secondary: buttonVariants({ variant: "outline" }),
  icon: buttonVariants({ variant: "outline", size: "icon" }),
  text: buttonVariants({ variant: "link", className: "h-auto px-0 has-[>svg]:px-0" }),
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
        "scroll-mt-20 rounded-lg border border-line bg-white p-4 shadow-xs sm:p-5",
        className,
      )}
    >
      {(title || aside) && (
        <div className="mb-3.5 flex items-center justify-between gap-3">
          {title && (
            <h2 className="text-sm font-semibold text-ink">{title}</h2>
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
      <Label htmlFor={htmlFor} className="font-normal text-sub">
        {label}
      </Label>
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
  return <ShadcnSwitch checked={checked} onCheckedChange={onChange} aria-label={label} disabled={disabled} />;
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
    <ToggleGroup
      type="single"
      value={value}
      // 고른 것을 다시 누르면 빈 값이 오는데, 하나는 늘 골라져 있어야 해서 무시합니다.
      onValueChange={(next) => next && onChange(next as T)}
      aria-label={label}
      disabled={disabled}
      // spacing 을 0보다 크게 줘야 shadcn 이 첫·끝 칸의 한쪽 모서리만 둥글리지 않습니다.
      // 바깥 8px − 안쪽 여백 2px = 칸 6px 로 맞춰 안팎 모서리가 같은 곡선으로 보이게 합니다.
      spacing={0.5}
      className="grid w-full auto-cols-fr grid-flow-col rounded-lg bg-surface p-0.5"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="h-8 rounded-md text-sm font-medium text-sub hover:bg-white/60 hover:text-ink data-[state=on]:bg-white data-[state=on]:font-semibold data-[state=on]:text-ink data-[state=on]:shadow-[0_0_0_1px_var(--color-line),0_1px_2px_rgb(0_0_0/0.08)]"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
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
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            disabled={saving}
            className="text-white hover:bg-ink-soft hover:text-white"
          >
            {cancelLabel}
          </Button>
          {/* 폼의 저장(submit) 버튼입니다. 막대는 폼 안에 그려야 합니다. */}
          <Button type="submit" disabled={saving} className="bg-white text-ink hover:bg-surface">
            {saving ? "저장 중" : saveLabel}
          </Button>
        </div>
      </div>
    </>
  );
}

type MenuItem = {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
};

/** ⋯ 버튼을 누르면 펼쳐지는 메뉴. 위험한 항목(danger)은 구분선 아래에 모입니다. */
export function MoreMenu({
  items,
  label = "더 보기",
}: {
  items: MenuItem[];
  label?: string;
}) {
  const safe = items.filter((item) => !item.danger);
  const danger = items.filter((item) => item.danger);
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label={label}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {safe.map((item) => (
          <DropdownMenuItem key={item.label} disabled={item.disabled} onSelect={item.onSelect}>
            {item.icon}
            {item.label}
          </DropdownMenuItem>
        ))}
        {safe.length > 0 && danger.length > 0 && <DropdownMenuSeparator />}
        {danger.map((item) => (
          <DropdownMenuItem key={item.label} variant="destructive" disabled={item.disabled} onSelect={item.onSelect}>
            {item.icon}
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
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
            <ChevronLeft className="size-5" />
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
    <Button
      type="button"
      variant="outline"
      size="xs"
      aria-label={`${label} 복사`}
      onClick={() => {
        navigator.clipboard?.writeText(value).then(
          () => setCopied(true),
          () => undefined,
        );
      }}
      className={cn("font-normal", copied ? "border-done text-done hover:text-done" : "text-sub")}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? "복사됨" : "복사"}
    </Button>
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

type ConfirmOptions = {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  /** 지우기처럼 되돌릴 수 없는 일이면 빨간 버튼으로 */
  danger?: boolean;
};

type ConfirmRequest = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

/** 확인 창을 띄우고, 누른 버튼에 따라 true/false 를 돌려줍니다. AdminConfirmProvider 안에서만 씁니다. */
export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm 은 AdminConfirmProvider 안에서만 씁니다.");
  return confirm;
}

export function AdminConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const [open, setOpen] = useState(false);
  const resolved = useRef(false);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolved.current = false;
        setRequest({ ...options, resolve });
        setOpen(true);
      }),
    [],
  );

  const finish = (ok: boolean) => {
    if (!resolved.current) {
      resolved.current = true;
      request?.resolve(ok);
    }
    setOpen(false);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialog open={open} onOpenChange={(next) => !next && finish(false)}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>{request?.title}</AlertDialogTitle>
            {request?.description && (
              <AlertDialogDescription className="whitespace-pre-line">{request.description}</AlertDialogDescription>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => finish(false)}>취소</AlertDialogCancel>
            <AlertDialogAction variant={request?.danger ? "destructive" : "default"} onClick={() => finish(true)}>
              {request?.confirmLabel ?? "확인"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext.Provider>
  );
}

/** 불러오는 중·오류·결과 없음 안내 */
export function AdminState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-14 text-center">
      {icon && (
        <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-surface text-sub [&_svg]:size-5">
          {icon}
        </span>
      )}
      <p className="text-sm font-medium text-ink">{title}</p>
      {description && <p className="text-sm text-sub">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function AdminLoading({ label = "불러오고 있습니다" }: { label?: string }) {
  return (
    <p role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-sub">
      <LoaderCircle aria-hidden className="size-4 animate-spin" />
      {label}
    </p>
  );
}

/**
 * 관리자 화면의 글씨 색·둥글기(globals.css 의 .admin-scope)를 켭니다.
 * 메뉴·확인 창은 body 바로 아래에 그려져서, 화면 틀이 아니라 html 에 붙여야 같이 바뀝니다.
 */
export function useAdminScope() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("admin-scope");
    return () => root.classList.remove("admin-scope");
  }, []);
}
