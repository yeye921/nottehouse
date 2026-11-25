import { cn } from "@/lib/cn";

type QuantityStepperProps = {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  /** 화면 낭독기용 이름 (예: "클리커 A 수량") */
  label: string;
};

const stepButton =
  "flex h-9 w-9 items-center justify-center text-base text-ink " +
  "disabled:cursor-not-allowed disabled:text-mute";

/** 빼기·더하기 버튼으로 수량을 고릅니다. */
export function QuantityStepper({
  value,
  min,
  max,
  onChange,
  disabled,
  label,
}: QuantityStepperProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex items-center rounded-md border border-line",
        disabled ? "bg-surface" : "bg-white",
      )}
    >
      <button
        type="button"
        aria-label="수량 줄이기"
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
        className={stepButton}
      >
        −
      </button>
      <span
        aria-live="polite"
        className={cn("w-8 text-center text-sm", disabled ? "text-mute" : "text-ink")}
      >
        {value}
      </span>
      <button
        type="button"
        aria-label="수량 늘리기"
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
        className={stepButton}
      >
        +
      </button>
    </div>
  );
}
