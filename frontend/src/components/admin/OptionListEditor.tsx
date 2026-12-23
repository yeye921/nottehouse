"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";
import { DragHandle, moveItem, SortableItem, SortableList } from "./Sortable";
import { adminButton, adminCellInput, Switch } from "./ui";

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

export const rowRemoveButton =
  "flex size-8 shrink-0 items-center justify-center rounded-md text-mute hover:bg-surface hover:text-danger " +
  "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-mute";

export function RemoveIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-3.5">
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
    <div id={id} className="scroll-mt-24">
      <div aria-hidden className="mb-1 hidden items-center gap-1 pl-7 pr-9 text-xs text-sub sm:flex">
        <span className="flex-1 px-2">옵션명</span>
        <span className="w-28 px-2 text-right">추가금</span>
        <span className="w-10 text-center sm:w-12">품절</span>
      </div>
      <ol ref={listRef} className="flex flex-col">
        <SortableList ids={rows.map((row) => row.key)} layout="list" onMove={(from, to) => onChange(moveItem(rows, from, to))}>
          {rows.map((row, index) => {
            const nameMissing = showErrors && !row.name.trim();
            const priceMissing = showErrors && row.extraPrice === "";
            return (
              <SortableItem
                key={row.key}
                id={row.key}
                disabled={disabled}
                className="flex items-center gap-1 border-t border-line bg-white py-1 first:border-t-0"
              >
                {(handle) => (
                  <>
                    <DragHandle handle={handle} label={`${index + 1}번째 옵션 순서 바꾸기`} disabled={disabled} />
                    <input
                      data-option-name={row.key}
                      aria-label={`${index + 1}번째 옵션명`}
                      placeholder="옵션명"
                      value={row.name}
                      maxLength={100}
                      disabled={disabled}
                      aria-invalid={nameMissing || undefined}
                      onChange={(event) => update(index, { name: event.target.value })}
                      onKeyDown={(event) => {
                        // 한글을 조합하는 중의 Enter는 글자를 확정하는 것이라 넘기지 않습니다.
                        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                        event.preventDefault();
                        handleEnter(index);
                      }}
                      className={cn(adminCellInput, "flex-1", nameMissing ? "border-danger" : "border-transparent")}
                    />
                    <div className="relative w-18 shrink-0 sm:w-28">
                      <input
                        aria-label={`${index + 1}번째 옵션 추가금 (원)`}
                        inputMode="numeric"
                        placeholder="0"
                        value={withCommas(row.extraPrice)}
                        disabled={disabled}
                        aria-invalid={priceMissing || undefined}
                        onChange={(event) =>
                          update(index, { extraPrice: event.target.value.replace(/\D/g, "").slice(0, 7) })
                        }
                        onKeyDown={(event) => {
                          if (event.key !== "Enter") return;
                          event.preventDefault();
                          handleEnter(index);
                        }}
                        className={cn(
                          adminCellInput,
                          "pr-6 text-right",
                          priceMissing ? "border-danger" : "border-transparent",
                        )}
                      />
                      <span aria-hidden className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-sub">
                        원
                      </span>
                    </div>
                    <div className="flex w-10 shrink-0 justify-center sm:w-12">
                      <Switch
                        checked={row.soldOut}
                        disabled={disabled}
                        label={`${index + 1}번째 옵션 품절`}
                        onChange={(soldOut) => update(index, { soldOut })}
                      />
                    </div>
                    <button
                      type="button"
                      className={rowRemoveButton}
                      disabled={disabled || rows.length === 1}
                      aria-label={`${index + 1}번째 옵션 지우기`}
                      onClick={() => onChange(rows.filter((_, i) => i !== index))}
                    >
                      <RemoveIcon />
                    </button>
                  </>
                )}
              </SortableItem>
            );
          })}
        </SortableList>
      </ol>

      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}
      <button
        type="button"
        className={cn(adminButton.text, "mt-2")}
        disabled={disabled || rows.length >= MAX_OPTIONS}
        onClick={add}
      >
        + 옵션 추가
      </button>
    </div>
  );
}
