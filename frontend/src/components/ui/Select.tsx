import { useId, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  /** 오류 문구. 있으면 테두리와 글씨가 오류 색으로 바뀝니다. */
  error?: string;
};

/** 눌러서 펼치는 선택 상자(드롭다운) */
export function Select({ label, error, id, className, children, ...props }: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const messageId = `${selectId}-message`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-note font-medium leading-5 text-ink">
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : undefined}
          className={cn(
            "h-11 w-full appearance-none rounded-md border bg-white pl-3.5 pr-10 text-base text-ink md:text-sm",
            "focus:border-ink focus:outline-none",
            "disabled:cursor-not-allowed disabled:bg-surface disabled:text-mute",
            error ? "border-danger" : "border-control",
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-sub"
        >
          <path d="M3.5 6l4.5 4.5L12.5 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {error && (
        <p id={messageId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
