import { useId, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  /** 오류 문구. 있으면 테두리와 글씨가 오류 색으로 바뀝니다. */
  error?: string;
  /** 입력칸 아래 안내 문구 */
  hint?: string;
  /** 이름을 화면에서 숨기고 입력칸 안의 흐린 글씨로 보여줍니다. 읽어 주는 프로그램에는 이름이 그대로 전해집니다. */
  hideLabel?: boolean;
  /** 넓은 화면에서 칸을 48px로 키웁니다. 로그인처럼 입력칸만 있는 화면에 씁니다. */
  large?: boolean;
};

export function Input({ label, error, hint, hideLabel, large, id, className, placeholder, ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className={cn("text-note font-medium leading-5 text-ink", hideLabel && "sr-only")}>
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        placeholder={placeholder ?? (hideLabel ? label : undefined)}
        className={cn(
          "h-11 rounded-md border bg-white px-3.5 text-base text-ink placeholder:text-mute",
          large ? "md:h-12 md:text-sm" : "md:text-sm",
          "focus:border-ink focus:outline-none",
          "disabled:bg-surface disabled:text-mute",
          error ? "border-danger" : "border-control",
          className,
        )}
        {...props}
      />
      {message && (
        <p id={messageId} className={cn("text-xs", error ? "text-danger" : "text-sub")}>
          {message}
        </p>
      )}
    </div>
  );
}
