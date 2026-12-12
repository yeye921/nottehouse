"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import { cn } from "@/lib/cn";
import type { CurationSlide } from "@/content/curation";

const AUTOPLAY_MS = 6000;
/** 손가락을 이만큼(px) 넘게 밀면 다음·이전 장으로 넘깁니다. */
const SWIPE_PX = 40;

/** 첫 화면 지붕 바로 아래(다락)의 큐레이션 슬라이드. 손가락으로 밀거나 버튼으로 넘깁니다. */
export function CurationSlider({ slides }: { slides: CurationSlide[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const count = slides.length;

  // 스크롤 위치로 넘기면 브라우저(특히 사파리)에 따라 버튼이 먹지 않아, 현재 장 번호로 직접 옮깁니다.
  const goTo = useCallback(
    (index: number) => setCurrent(((index % count) + count) % count),
    [count],
  );

  const handleTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // 세로 스크롤하려던 손짓은 무시합니다.
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
    goTo(current + (dx < 0 ? 1 : -1));
  };

  // 마우스를 올렸거나 안을 누르고 있을 때, 움직임 줄이기를 켠 사용자에게는 저절로 넘기지 않습니다.
  // current 가 바뀔 때마다 다시 시작하므로, 직접 넘긴 뒤에는 처음부터 6초를 다시 셉니다.
  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => {
      if (document.visibilityState === "visible") goTo(current + 1);
    }, AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [count, paused, current, goTo]);

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="추천 상품"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.image.src}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} / ${count}`}
              aria-hidden={index !== current}
              className="grid w-full shrink-0 gap-3.5 p-4 pb-6 md:grid-cols-2 md:items-center md:gap-12 md:px-10 md:py-7"
            >
              {/* 첫 화면에서 상품이 빨리 보이도록 사진을 가로로 길게 두어 높이를 줄입니다. */}
              <div className="aspect-2/1 overflow-hidden rounded-lg bg-surface">
                {/* 고정된 사진 몇 장이라 next/image 최적화 없이 그대로 씁니다. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.image.src}
                  alt={slide.image.alt}
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                  style={{ objectPosition: slide.image.position }}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col items-start">
                <p className="text-xs font-semibold tracking-[0.14em] text-sub">
                  {slide.eyebrow}
                </p>
                <h2 className="mt-1.5 whitespace-pre-line text-lg font-semibold tracking-[-0.03em] text-ink md:text-2xl">
                  {slide.title}
                </h2>
                <p className="mt-2 whitespace-pre-line text-xs text-sub md:text-sm">
                  {slide.description}
                </p>
                <Link
                  href={slide.href}
                  tabIndex={index === current ? undefined : -1}
                  className="mt-3.5 rounded-sm bg-ink px-5 py-2.5 text-sm text-white hover:bg-ink-soft"
                >
                  {slide.linkLabel}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {count > 1 && (
        <div className="flex items-center justify-center gap-3 pb-6">
          <ArrowButton
            label="이전 슬라이드"
            onClick={() => goTo(current - 1)}
            direction="prev"
          />
          <ol className="flex items-center gap-1.5">
            {slides.map((slide, index) => (
              <li key={slide.image.src}>
                <button
                  type="button"
                  aria-label={`${index + 1}번째 슬라이드 보기`}
                  aria-current={index === current}
                  onClick={() => goTo(index)}
                  className={cn(
                    "block h-1 rounded-full transition-all",
                    index === current
                      ? "w-6 bg-ink"
                      : "w-3 bg-line hover:bg-mute",
                  )}
                />
              </li>
            ))}
          </ol>
          <ArrowButton
            label="다음 슬라이드"
            onClick={() => goTo(current + 1)}
            direction="next"
          />
        </div>
      )}
    </section>
  );
}

function ArrowButton({
  label,
  onClick,
  direction,
}: {
  label: string;
  onClick: () => void;
  direction: "prev" | "next";
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-8 items-center justify-center rounded-full border border-line text-sub hover:border-mute hover:text-ink"
    >
      <svg
        viewBox="0 0 16 16"
        aria-hidden
        className="size-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path
          d={direction === "prev" ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5"}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
