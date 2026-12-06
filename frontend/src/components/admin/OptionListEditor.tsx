"use client";

import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";

export type OptionRow = {
  /** 화면에서 줄을 구분하는 값. 서버의 옵션 ID와는 다릅니다. */
  key: string;
  /** 이미 있는 옵션이면 서버의 ID, 새 옵션이면 null */
  id: number | null;
  name: string;
  extraPrice: string;
  soldOut: boolean;
};

type OptionListEditorProps = {
  rows: OptionRow[];
  disabled?: boolean;
  onChange: (rows: OptionRow[]) => void;
};

const smallButton =
  "rounded-sm border border-line bg-white px-2 py-1 text-xs text-ink hover:border-ink " +
  "disabled:cursor-not-allowed disabled:text-mute disabled:hover:border-line";

let nextKey = 0;
export function newOptionRow(): OptionRow {
  nextKey += 1;
  return { key: `new-${nextKey}`, id: null, name: "", extraPrice: "0", soldOut: false };
}

/** 옵션 이름·추가금·품절·순서 (A-04) */
export function OptionListEditor({ rows, disabled, onChange }: OptionListEditorProps) {
  const update = (index: number, patch: Partial<OptionRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const move = (index: number, offset: number) => {
    const next = [...rows];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    onChange(next);
  };

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 text-sm text-ink">스위치 옵션</legend>
      <p className="text-xs text-sub">
        위에서부터 고객 화면에 보이는 순서입니다. 주문된 적 있는 옵션을 지우면 주문 기록은 남고 고객 화면에서만
        사라집니다.
      </p>
      <ol className="flex flex-col gap-3">
        {rows.map((row, index) => (
          <li key={row.key} className="flex flex-col gap-3 rounded-md border border-line p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-sub">
                {index + 1}번째{row.id === null && " · 새 옵션"}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  className={smallButton}
                  disabled={disabled || index === 0}
                  onClick={() => move(index, -1)}
                  aria-label={`${index + 1}번째 옵션을 위로`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={smallButton}
                  disabled={disabled || index === rows.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label={`${index + 1}번째 옵션을 아래로`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={smallButton}
                  disabled={disabled || rows.length === 1}
                  onClick={() => onChange(rows.filter((_, i) => i !== index))}
                >
                  지우기
                </button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
              <Input
                label="옵션명"
                value={row.name}
                maxLength={100}
                disabled={disabled}
                onChange={(event) => update(index, { name: event.target.value })}
              />
              <Input
                label="추가금 (원)"
                inputMode="numeric"
                value={row.extraPrice}
                disabled={disabled}
                onChange={(event) => update(index, { extraPrice: event.target.value.replace(/\D/g, "") })}
              />
            </div>
            <Checkbox
              label="품절"
              checked={row.soldOut}
              disabled={disabled}
              onChange={(event) => update(index, { soldOut: event.target.checked })}
            />
          </li>
        ))}
      </ol>
      <div>
        <button
          type="button"
          className="h-11 rounded-md border border-line bg-white px-4 text-sm text-ink hover:border-ink disabled:text-mute"
          disabled={disabled || rows.length >= 50}
          onClick={() => onChange([...rows, newOptionRow()])}
        >
          옵션 추가
        </button>
      </div>
    </fieldset>
  );
}
