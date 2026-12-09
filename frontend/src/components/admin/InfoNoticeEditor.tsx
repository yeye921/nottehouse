"use client";

import { Input } from "@/components/ui/Input";
import { site } from "@/config/site";

export type InfoNoticeRow = {
  /** 화면에서 줄을 구분하는 값 */
  key: string;
  label: string;
  value: string;
};

type InfoNoticeEditorProps = {
  rows: InfoNoticeRow[];
  disabled?: boolean;
  onChange: (rows: InfoNoticeRow[]) => void;
};

export const MAX_INFO_NOTICES = 30;

const smallButton =
  "rounded-sm border border-line bg-white px-2 py-1 text-xs text-ink hover:border-ink " +
  "disabled:cursor-not-allowed disabled:text-mute disabled:hover:border-line";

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
export function InfoNoticeEditor({ rows, disabled, onChange }: InfoNoticeEditorProps) {
  const update = (index: number, patch: Partial<InfoNoticeRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const move = (index: number, offset: number) => {
    const next = [...rows];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    onChange(next);
  };

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 text-sm text-ink">상품 정보 고시</legend>
      <p className="text-xs text-sub">
        상품 상세 아래쪽에 위에서부터 이 순서로 보입니다. 품목에 맞지 않는 항목은 지우고, 필요한 항목은 추가해
        주세요. 하나도 없으면 고객 화면에 나오지 않습니다.
      </p>
      {rows.length > 0 && (
        <ol className="flex flex-col gap-3">
          {rows.map((row, index) => (
            <li key={row.key} className="flex flex-col gap-3 rounded-md border border-line p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-sub">{index + 1}번째</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    className={smallButton}
                    disabled={disabled || index === 0}
                    onClick={() => move(index, -1)}
                    aria-label={`${index + 1}번째 항목을 위로`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={smallButton}
                    disabled={disabled || index === rows.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={`${index + 1}번째 항목을 아래로`}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={smallButton}
                    disabled={disabled}
                    onClick={() => onChange(rows.filter((_, i) => i !== index))}
                  >
                    지우기
                  </button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
                <Input
                  label="항목명"
                  value={row.label}
                  maxLength={50}
                  disabled={disabled}
                  onChange={(event) => update(index, { label: event.target.value })}
                />
                <Input
                  label="내용"
                  value={row.value}
                  maxLength={500}
                  disabled={disabled}
                  onChange={(event) => update(index, { value: event.target.value })}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
      <div>
        <button
          type="button"
          className="h-11 rounded-md border border-line bg-white px-4 text-sm text-ink hover:border-ink disabled:text-mute"
          disabled={disabled || rows.length >= MAX_INFO_NOTICES}
          onClick={() => onChange([...rows, newInfoNoticeRow()])}
        >
          항목 추가
        </button>
      </div>
    </fieldset>
  );
}
