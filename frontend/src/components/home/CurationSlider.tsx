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

/** 바꾸면 globals.css 의 .carousel-progress 시간도 같이 바꿉니다. */
const AUTOPLAY_MS = 3000;
/** 손가락을 이만큼(px) 넘게 밀면 다음·이전 장으로 넘깁니다. */
const SWIPE_PX = 40;

/**
 * 첫 화면 지붕 바로 아래(다락)의 추천 칸. 3초마다 저절로 옆으로 넘어갑니다.
 * 화살표 버튼 없이 진행 막대로 지금 장과 남은 시간을 보여 주고, 막대를 누르면 그 장으로 갑니다.
 */
export function CurationSlider({ slides }: { slides: CurationSlide[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  // 다른 탭을 보는 동안에는 멈췄다가, 돌아오면 이어서 넘깁니다.
  const [hidden, setHidden] = useState(false);
  const [touched, setTouched] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const count = slides.length;

  const goTo = useCallback(
    (index: number) => {
      setTouched(true);
      setCurrent(((index % count) + count) % count);
    },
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

  // 마우스를 올렸을 때, 다른 탭을 볼 때, 움직임 줄이기를 켠 사용자에게는 저절로 넘기지 않습니다.
  // current 가 바뀔 때마다 다시 시작하므로, 직접 넘긴 뒤에는 처음부터 다시 셉니다.
  useEffect(() => {
    const update = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const stopped = paused || hidden;

  useEffect(() => {
    if (count < 2 || stopped) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => goTo(current + 1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [count, stopped, current, goTo]);

  if (count === 0) return null;
  const slide = slides[current];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="추천 상품"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="grid gap-3.5 p-4 pb-6 md:grid-cols-2 md:items-center md:gap-12 md:px-10 md:py-7"
    >
      {/* 첫 화면에서 상품이 빨리 보이도록 사진을 가로로 길게 두어 높이를 줄입니다. */}
      {/* 사진을 눌러도 "상품 보기"와 같은 곳으로 갑니다. 같은 링크가 두 번 읽히지 않게 읽기 도구와 탭 이동에서는 뺍니다. */}
      <Link
        href={slide.href}
        aria-hidden
        tabIndex={-1}
        draggable={false}
        className="block aspect-2/1 overflow-hidden rounded-md bg-surface"
      >
        <div
          className="flex h-full transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {slides.map((item, index) => (
            // 고정된 사진 몇 장이라 next/image 최적화 없이 그대로 씁니다.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={item.image.src}
              src={item.image.src}
              alt={index === current ? item.image.alt : ""}
              aria-hidden={index !== current}
              loading={index === 0 ? "eager" : "lazy"}
              decoding="async"
              style={{ objectPosition: item.image.position }}
              className="h-full w-full shrink-0 object-cover"
            />
          ))}
        </div>
      </Link>

      <div className="flex min-w-0 flex-col items-start">
        {/* key 가 바뀌면 글이 살짝 올라오며 다시 나타납니다. */}
        <div
          key={current}
          aria-live={paused ? "polite" : "off"}
          // 처음 뜰 때는 글이 바로 보이게 하고, 넘어갈 때만 올라오게 합니다.
          className={cn("flex flex-col items-start", touched && "carousel-text")}
        >
          <p className="text-xs font-semibold tracking-[0.14em] text-sub">
            {slide.eyebrow}
          </p>
          <h2 className="mt-1.5 whitespace-pre-line text-lg font-semibold tracking-[-0.03em] text-ink md:text-xl">
            {slide.title}
          </h2>
          <p className="mt-2 whitespace-pre-line text-xs text-sub md:text-sm">
            {slide.description}
          </p>
          <Link
            href={slide.href}
            className="mt-3.5 rounded-sm bg-ink px-5 py-2.5 text-sm text-white hover:bg-ink-soft"
          >
            {slide.linkLabel}
          </Link>
        </div>

        {count > 1 && (
          <ol className="mt-5 flex w-full max-w-60 gap-1.5">
            {slides.map((item, index) => (
              <li key={item.image.src} className="flex-1">
                <button
                  type="button"
                  aria-label={`${index + 1}번째 추천 보기`}
                  aria-current={index === current}
                  onClick={() => goTo(index)}
                  className="block w-full py-2"
                >
                  <span className="relative block h-0.5 overflow-hidden bg-line">
                    {index <= current && (
                      <span
                        // 지금 장의 막대는 장이 바뀔 때마다 처음부터 다시 채웁니다.
                        key={index === current ? current : "done"}
                        className={cn(
                          "absolute inset-y-0 left-0 bg-ink",
                          index === current ? "carousel-progress" : "w-full",
                        )}
                        style={
                          index === current
                            ? { animationPlayState: stopped ? "paused" : "running" }
                            : undefined
                        }
                      />
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
