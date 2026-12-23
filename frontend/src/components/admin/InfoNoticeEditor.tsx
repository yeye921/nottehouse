"use client";

import { site } from "@/config/site";
import { cn } from "@/lib/cn";
import { RemoveIcon, rowInput, rowRemoveButton } from "./OptionListEditor";
import { DragHandle, moveItem, SortableItem, SortableList } from "./Sortable";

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

/** 상품 정보 고시 항목·내용·순서 (A-02, P-09) */
export function InfoNoticeEditor({ id, rows, disabled, showErrors, error, onChange }: InfoNoticeEditorProps) {
  const update = (index: number, patch: Partial<InfoNoticeRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const border = (empty: boolean) => (showErrors && empty ? "border-danger" : "border-line");

  return (
    <fieldset id={id} className="flex scroll-mt-20 flex-col gap-3">
      <legend className="mb-1.5 text-base font-semibold text-ink">상품 정보 고시</legend>
      <p className="text-xs text-sub">
        상품 상세 아래쪽에 위에서부터 이 순서로 보입니다. 품목에 맞지 않는 항목은 지우고, 필요한 항목은 추가해
        주세요. 하나도 없으면 고객 화면에 나오지 않습니다.
      </p>
      {rows.length > 0 && (
        <div className="flex flex-col gap-2">
          <div aria-hidden className="hidden gap-2 pl-8 pr-13 text-xs text-sub sm:flex">
            <span className="w-48">항목명</span>
            <span className="flex-1">내용</span>
          </div>
          <ol className="flex flex-col gap-2">
            <SortableList
              ids={rows.map((row) => row.key)}
              layout="list"
              onMove={(from, to) => onChange(moveItem(rows, from, to))}
            >
              {rows.map((row, index) => (
                <SortableItem key={row.key} id={row.key} disabled={disabled} className="rounded-md bg-white">
                  {(handle) => (
                    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                      <DragHandle handle={handle} label={`${index + 1}번째 항목 순서 바꾸기`} disabled={disabled} />
                      <input
                        aria-label={`${index + 1}번째 항목명`}
                        placeholder="항목명"
                        value={row.label}
                        maxLength={50}
                        disabled={disabled}
                        aria-invalid={showErrors && !row.label.trim() ? true : undefined}
                        onChange={(event) => update(index, { label: event.target.value })}
                        className={cn(rowInput, "w-0 flex-1 sm:w-48 sm:flex-none", border(!row.label.trim()))}
                      />
                      <button
                        type="button"
                        className={cn(rowRemoveButton, "sm:order-last")}
                        disabled={disabled}
                        aria-label={`${index + 1}번째 항목 지우기`}
                        onClick={() => onChange(rows.filter((_, i) => i !== index))}
                      >
                        <RemoveIcon />
                      </button>
                      <div className="flex w-full pl-8 sm:w-0 sm:flex-1 sm:pl-0">
                        <input
                          aria-label={`${index + 1}번째 항목 내용`}
                          placeholder="내용"
                          value={row.value}
                          maxLength={500}
                          disabled={disabled}
                          aria-invalid={showErrors && !row.value.trim() ? true : undefined}
                          onChange={(event) => update(index, { value: event.target.value })}
                          className={cn(rowInput, "w-0 flex-1", border(!row.value.trim()))}
                        />
                      </div>
                    </div>
                  )}
                </SortableItem>
              ))}
            </SortableList>
          </ol>
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="h-11 rounded-md border border-line bg-white px-4 text-sm text-ink hover:border-ink disabled:text-mute"
          disabled={disabled || rows.length >= MAX_INFO_NOTICES}
          onClick={() => onChange([...rows, newInfoNoticeRow()])}
        >
          항목 추가
        </button>
        <span className="text-xs text-sub">
          {rows.length} / {MAX_INFO_NOTICES}개
        </span>
      </div>
    </fieldset>
  );
}
