import { useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  /** 오류 문구. 있으면 테두리와 글씨가 오류 색으로 바뀝니다. */
  error?: string;
  /** 입력칸 아래 안내 문구 */
  hint?: string;
};

/** 여러 줄 입력칸 */
export function Textarea({ label, error, hint, id, className, ...props }: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const messageId = `${textareaId}-message`;
  const message = error ?? hint;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={textareaId} className="text-note font-medium leading-5 text-ink">
        {label}
      </label>
      <textarea
        id={textareaId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          "min-h-32 rounded-md border bg-white px-3.5 py-2.5 text-base text-ink placeholder:text-mute md:text-sm",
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
