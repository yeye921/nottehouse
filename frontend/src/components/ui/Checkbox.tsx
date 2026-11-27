import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: ReactNode;
  /** 오류 문구. 있으면 아래에 오류 색으로 보여줍니다. */
  error?: string;
};

export function Checkbox({ label, error, id, className, ...props }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="flex items-start gap-2 text-sm text-ink">
        <input
          id={inputId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : undefined}
          className={cn("mt-0.5 h-4 w-4 shrink-0 accent-point", className)}
          {...props}
        />
        <span>{label}</span>
      </label>
      {error && (
        <p id={messageId} className="pl-6 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
