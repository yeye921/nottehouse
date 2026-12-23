"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { site } from "@/config/site";
import { cn } from "@/lib/cn";
import { RemoveIcon, rowRemoveButton } from "./OptionListEditor";
import { DragHandle, moveItem, SortableItem, SortableList } from "./Sortable";
import { adminButton, adminCellInput } from "./ui";

export type InfoNoticeRow = {
  /** 화면에서 줄을 구분하는 값 */
  key: string;
  label: string;
  value: string;
};

type InfoNoticeEditorProps = {
  id?: string;
  rows: InfoNoticeRow[];
  disabled?: boolean;
  /** true면 비어 있는 칸을 오류 색으로 보여줍니다. */
  showErrors?: boolean;
  error?: string;
  onChange: (rows: InfoNoticeRow[]) => void;
};

export const MAX_INFO_NOTICES = 30;

let nextKey = 0;
export function newInfoNoticeRow(label = "", value = ""): InfoNoticeRow {
  nextKey += 1;
  return { key: `notice-${nextKey}`, label, value };
}

/** 새 상품에 미리 채우는 항목. 회사 정보처럼 상품마다 같은 값은 내용까지 채웁니다. */
export function defaultInfoNoticeRows(): InfoNoticeRow[] {
  const { companyName, phone } = site.business;
  return [
    newInfoNoticeRow("품명 및 모델명"),
    newInfoNoticeRow("재질"),
    newInfoNoticeRow("크기"),
    newInfoNoticeRow("제조자(수입자)", companyName),
    newInfoNoticeRow("제조국", "대한민국"),
    newInfoNoticeRow("취급 시 주의사항"),
    newInfoNoticeRow("품질보증기준", "관련 법 및 소비자분쟁해결기준에 따름"),
    newInfoNoticeRow("A/S 책임자와 전화번호", `${companyName} ${phone}`),
  ];
}

/** 상품 정보 고시 항목·내용·순서 (A-02, P-09). 평소에는 접어 두고 요약만 보여줍니다. */
export function InfoNoticeEditor({ id, rows, disabled, showErrors, error, onChange }: InfoNoticeEditorProps) {
  const [opened, setOpened] = useState(false);
  // 빠진 칸이 있다고 알려야 할 때는 펼쳐서 보여줍니다.
  const open = opened || Boolean(showErrors);
  const bodyId = useId();

  const update = (index: number, patch: Partial<InfoNoticeRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const empty = rows.filter((row) => !row.label.trim() || !row.value.trim()).length;
  const summary =
    rows.length === 0
      ? "항목 없음 · 고객 화면에 나오지 않습니다"
      : empty > 0
        ? `${rows.length}개 항목 · ${empty}개 비어 있음`
        : `${rows.length}개 항목 · 모두 입력됨`;

  return (
    <section id={id} className="scroll-mt-24 rounded-lg border border-line bg-white">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpened(!open)}
        className="flex w-full items-center justify-between gap-3 p-4 text-left sm:p-5"
      >
        <span className="flex flex-col gap-0.5">
          <span className="text-base font-semibold text-ink">상품 정보 고시</span>
          <span className={cn("text-xs", empty > 0 ? "text-point-strong" : "text-sub")}>{summary}</span>
        </span>
        <Icon name="chevron-down" className={cn("size-4 shrink-0 text-sub transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div id={bodyId} className="border-t border-line px-4 pb-4 pt-3 sm:px-5 sm:pb-5">
          {rows.length > 0 && (
            <>
              <div aria-hidden className="mb-1 hidden items-center gap-1 pl-7 pr-9 text-xs text-sub sm:flex">
                <span className="w-44 px-2">항목명</span>
                <span className="flex-1 px-2">내용</span>
              </div>
              <ol className="flex flex-col">
                <SortableList
                  ids={rows.map((row) => row.key)}
                  layout="list"
                  onMove={(from, to) => onChange(moveItem(rows, from, to))}
                >
                  {rows.map((row, index) => {
                    const labelMissing = showErrors && !row.label.trim();
                    const valueMissing = showErrors && !row.value.trim();
                    return (
                      <SortableItem
                        key={row.key}
                        id={row.key}
                        disabled={disabled}
                        className="flex items-start gap-1 border-t border-line bg-white py-1 first:border-t-0 sm:items-center"
                      >
                        {(handle) => (
                          <>
                            <DragHandle handle={handle} label={`${index + 1}번째 항목 순서 바꾸기`} disabled={disabled} />
                            <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:gap-1">
                              <input
                                aria-label={`${index + 1}번째 항목명`}
                                placeholder="항목명"
                                value={row.label}
                                maxLength={50}
                                disabled={disabled}
                                aria-invalid={labelMissing || undefined}
                                onChange={(event) => update(index, { label: event.target.value })}
                                className={cn(
                                  adminCellInput,
                                  "font-medium sm:w-44 sm:flex-none sm:font-normal",
                                  labelMissing ? "border-danger" : "border-transparent",
                                )}
                              />
                              <input
                                aria-label={`${index + 1}번째 항목 내용`}
                                placeholder="내용"
                                value={row.value}
                                maxLength={500}
                                disabled={disabled}
                                aria-invalid={valueMissing || undefined}
                                onChange={(event) => update(index, { value: event.target.value })}
                                className={cn(
                                  adminCellInput,
                                  "sm:flex-1",
                                  valueMissing ? "border-danger" : "border-transparent",
                                )}
                              />
                            </div>
                            <button
                              type="button"
                              className={rowRemoveButton}
                              disabled={disabled}
                              aria-label={`${index + 1}번째 항목 지우기`}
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
            </>
          )}
          {error && (
            <p role="alert" className="mt-2 text-xs text-danger">
              {error}
            </p>
          )}
          <button
            type="button"
            className={cn(adminButton.text, "mt-2")}
            disabled={disabled || rows.length >= MAX_INFO_NOTICES}
            onClick={() => onChange([...rows, newInfoNoticeRow()])}
          >
            + 항목 추가
          </button>
        </div>
      )}
    </section>
  );
}
