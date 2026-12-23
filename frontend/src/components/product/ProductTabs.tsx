"use client";

import { useRef, useState, type ReactNode } from "react";
import { site } from "@/config/site";
import { cn } from "@/lib/cn";

type Tab = "detail" | "review" | "qna";

const tabs: { id: Tab; label: string }[] = [
  { id: "detail", label: "상세정보" },
  { id: "review", label: "리뷰" },
  { id: "qna", label: "Q&A" },
];

type ProductTabsProps = {
  /** 상세 이미지와 상품 정보 고시 */
  detail: ReactNode;
};

/** 상품 상세 아래의 상세정보·리뷰·Q&A 탭. 리뷰와 Q&A는 기능이 생기기 전까지 안내만 보여 줍니다. (P-02) */
export function ProductTabs({ detail }: ProductTabsProps) {
  const [current, setCurrent] = useState<Tab>("detail");
  const barRef = useRef<HTMLDivElement>(null);

  const select = (tab: Tab) => {
    setCurrent(tab);
    // 아래로 내려 읽다가 탭을 바꾸면 새 내용의 처음부터 보이게 탭 줄로 올립니다.
    const bar = barRef.current;
    if (bar && bar.getBoundingClientRect().top < 56) {
      bar.scrollIntoView({ block: "start" });
    }
  };

  return (
    <section className="flex flex-col">
      <div
        ref={barRef}
        role="tablist"
        aria-label="상품 정보"
        className="sticky top-14 z-5 -mx-4 grid scroll-mt-14 grid-cols-3 border-b border-line bg-white md:mx-0 md:flex md:gap-8"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`product-tab-${tab.id}`}
            aria-selected={current === tab.id}
            aria-controls={`product-panel-${tab.id}`}
            onClick={() => select(tab.id)}
            className={cn(
              "-mb-px border-b-2 py-3.5 text-sm transition-colors md:px-1 md:py-4 md:text-base",
              current === tab.id ? "border-ink font-semibold text-ink" : "border-transparent text-sub hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`product-panel-${current}`}
        aria-labelledby={`product-tab-${current}`}
        className="pt-8 md:pt-10"
      >
        {current === "detail" && detail}
        {current === "review" && (
          <EmptyPanel title="아직 리뷰가 없습니다." />
        )}
        {current === "qna" && (
          <EmptyPanel
            title="상품 문의는 준비 중입니다."
            description={`궁금한 점은 대표번호 ${site.business.phone}로 문의해 주세요.`}
          />
        )}
      </div>
    </section>
  );
}

function EmptyPanel({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-20 text-center">
      <p className="text-sm font-semibold text-ink md:text-base">{title}</p>
      {description && <p className="text-xs text-sub md:text-sm">{description}</p>}
    </div>
  );
}
