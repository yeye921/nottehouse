"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";
import { DragHandle, moveItem, SortableItem, SortableList } from "./Sortable";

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
  id?: string;
  rows: OptionRow[];
  disabled?: boolean;
  /** true면 비어 있는 칸을 오류 색으로 보여줍니다. */
  showErrors?: boolean;
  error?: string;
  onChange: (rows: OptionRow[]) => void;
};

export const MAX_OPTIONS = 50;

/** 표처럼 한 줄에 놓는 입력칸 */
export const rowInput =
  "h-11 min-w-0 rounded-md border bg-white px-3 text-base text-ink placeholder:text-mute " +
  "focus:border-point focus:outline-none disabled:bg-surface disabled:text-mute";

export const rowRemoveButton =
  "flex size-11 shrink-0 items-center justify-center rounded-md text-sub hover:text-danger " +
  "disabled:cursor-not-allowed disabled:text-mute";

export function RemoveIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4">
      <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
    </svg>
  );
}

let nextKey = 0;
export function newOptionRow(): OptionRow {
  nextKey += 1;
  return { key: `new-${nextKey}`, id: null, name: "", extraPrice: "0", soldOut: false };
}

const withCommas = (digits: string) => (digits === "" ? "" : Number(digits).toLocaleString("ko-KR"));

/** 옵션 이름·추가금·품절·순서 (A-04) */
export function OptionListEditor({ id, rows, disabled, showErrors, error, onChange }: OptionListEditorProps) {
  const listRef = useRef<HTMLOListElement>(null);

  const update = (index: number, patch: Partial<OptionRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const focusName = (key: string) => {
    // 새 줄이 그려진 뒤에 그 줄의 옵션명 칸으로 옮깁니다.
    requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLInputElement>(`[data-option-name="${key}"]`)?.focus();
    });
  };

  /** Enter를 누르면 바로 아랫줄에 새 옵션을 만듭니다. 마지막 줄이 아니면 아랫줄로만 옮깁니다. */
  const handleEnter = (index: number) => {
    if (index < rows.length - 1) {
      focusName(rows[index + 1].key);
      return;
    }
    if (rows.length >= MAX_OPTIONS) return;
    const row = newOptionRow();
    onChange([...rows, row]);
    focusName(row.key);
  };

  const add = () => {
    const row = newOptionRow();
    onChange([...rows, row]);
    focusName(row.key);
  };

  return (
    <fieldset id={id} className="flex scroll-mt-20 flex-col gap-3">
      <legend className="mb-1.5 text-base font-semibold text-ink">스위치 옵션</legend>
      <p className="text-xs text-sub">
        위에서부터 고객 화면에 보이는 순서입니다. 왼쪽 손잡이를 끌어 순서를 바꾸고, Enter를 누르면 다음 줄로
        넘어갑니다. 주문된 적 있는 옵션을 지우면 주문 기록은 남고 고객 화면에서만 사라집니다.
      </p>

      <div className="flex flex-col gap-2">
        <div aria-hidden className="hidden gap-2 pl-8 pr-13 text-xs text-sub sm:flex">
          <span className="flex-1">옵션명</span>
          <span className="w-32">추가금 (원)</span>
          <span className="w-14 text-center">품절</span>
        </div>
        <ol ref={listRef} className="flex flex-col gap-2">
          <SortableList
            ids={rows.map((row) => row.key)}
            layout="list"
            onMove={(from, to) => onChange(moveItem(rows, from, to))}
          >
            {rows.map((row, index) => (
              <SortableItem key={row.key} id={row.key} disabled={disabled} className="rounded-md bg-white">
                {(handle) => (
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <DragHandle handle={handle} label={`${index + 1}번째 옵션 순서 바꾸기`} disabled={disabled} />
                    <input
                      data-option-name={row.key}
                      aria-label={`${index + 1}번째 옵션명`}
                      placeholder="옵션명 (예: 갈축)"
                      value={row.name}
                      maxLength={100}
                      disabled={disabled}
                      aria-invalid={showErrors && !row.name.trim() ? true : undefined}
                      onChange={(event) => update(index, { name: event.target.value })}
                      onKeyDown={(event) => {
                        // 한글을 조합하는 중의 Enter는 글자를 확정하는 것이라 넘기지 않습니다.
                        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                        event.preventDefault();
                        handleEnter(index);
                      }}
                      className={cn(
                        rowInput,
                        "w-0 flex-1",
                        showErrors && !row.name.trim() ? "border-danger" : "border-line",
                      )}
                    />
                    <button
                      type="button"
                      className={cn(rowRemoveButton, "sm:order-last")}
                      disabled={disabled || rows.length === 1}
                      aria-label={`${index + 1}번째 옵션 지우기`}
                      onClick={() => onChange(rows.filter((_, i) => i !== index))}
                    >
                      <RemoveIcon />
                    </button>
                    <div className="flex w-full items-center gap-2 pl-8 sm:w-auto sm:pl-0">
                      <input
                        aria-label={`${index + 1}번째 옵션 추가금`}
                        inputMode="numeric"
                        placeholder="0"
                        value={withCommas(row.extraPrice)}
                        disabled={disabled}
                        aria-invalid={showErrors && row.extraPrice === "" ? true : undefined}
                        onChange={(event) =>
                          update(index, { extraPrice: event.target.value.replace(/\D/g, "").slice(0, 7) })
                        }
                        onKeyDown={(event) => {
                          if (event.key !== "Enter") return;
                          event.preventDefault();
                          handleEnter(index);
                        }}
                        className={cn(
                          rowInput,
                          "w-0 flex-1 text-right sm:w-32 sm:flex-none",
                          showErrors && row.extraPrice === "" ? "border-danger" : "border-line",
                        )}
                      />
                      <label className="flex h-11 w-14 shrink-0 items-center justify-center gap-1.5 text-xs text-sub">
                        <input
                          type="checkbox"
                          checked={row.soldOut}
                          disabled={disabled}
                          aria-label={`${index + 1}번째 옵션 품절`}
                          onChange={(event) => update(index, { soldOut: event.target.checked })}
                          className="h-4 w-4 accent-point"
                        />
                        <span className="sm:hidden">품절</span>
                      </label>
                    </div>
                  </div>
                )}
              </SortableItem>
            ))}
          </SortableList>
        </ol>
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="h-11 rounded-md border border-line bg-white px-4 text-sm text-ink hover:border-ink disabled:text-mute"
          disabled={disabled || rows.length >= MAX_OPTIONS}
          onClick={add}
        >
          옵션 추가
        </button>
        <span className="text-xs text-sub">
          {rows.length} / {MAX_OPTIONS}개
        </span>
      </div>
    </fieldset>
  );
}
