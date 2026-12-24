"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getPopup, type Popup } from "@/lib/api";
import { imageUrl } from "@/lib/image";

// "오늘 하루 열지 않음"을 누른 날짜를 이 브라우저에만 적어 둡니다. (P-13)
const HIDDEN_DATE_KEY = "nottehouse.popup.hiddenDate";

/** 이 브라우저 시간으로 오늘 날짜(YYYY-MM-DD) */
function today(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function hiddenToday(): boolean {
  try {
    return window.localStorage.getItem(HIDDEN_DATE_KEY) === today();
  } catch {
    return false;
  }
}

/**
 * 첫 화면 가운데에 뜨는 팝업 (P-13). 뒤를 어둡게 덮고, 바깥을 누르거나 Esc를 누르면 닫힙니다.
 * 폰에서는 화면을 많이 가려서 띄우지 않고, 서버에 묻지도 않습니다.
 */
export function HomePopup() {
  const [popup, setPopup] = useState<Popup | null>(null);

  useEffect(() => {
    if (!window.matchMedia("(min-width: 48rem)").matches || hiddenToday()) return;
    let cancelled = false;
    getPopup()
      .then((found) => {
        if (!cancelled) setPopup(found);
      })
      // 팝업은 없어도 되는 안내라, 불러오지 못하면 조용히 띄우지 않습니다.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!popup) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPopup(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [popup]);

  if (!popup) return null;

  const close = () => setPopup(null);
  const hideToday = () => {
    try {
      window.localStorage.setItem(HIDDEN_DATE_KEY, today());
    } catch {
      // 저장소를 막아 둔 브라우저에서는 이번에만 닫힙니다.
    }
    close();
  };

  const image = (
    // 관리자가 올린 그림을 비율 그대로 보여줍니다.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl(popup.imageUrl)}
      alt="노뜨하우스 안내"
      className="block max-h-[calc(100dvh-10rem)] w-full bg-surface object-contain"
    />
  );

  return (
    <div className="fixed inset-0 z-40 hidden items-center justify-center md:flex">
      <div aria-hidden onClick={close} className="absolute inset-0 bg-ink/40" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="안내 팝업"
        className="popup-in relative w-110 overflow-hidden rounded-lg bg-white shadow-lg"
      >
        {popup.linkUrl === null ? (
          image
        ) : popup.linkUrl.startsWith("/") ? (
          <Link href={popup.linkUrl} onClick={close}>
            {image}
          </Link>
        ) : (
          <a href={popup.linkUrl} target="_blank" rel="noopener noreferrer">
            {image}
          </a>
        )}
        <div className="flex items-center justify-between border-t border-line px-5 text-sm text-sub">
          <button type="button" onClick={hideToday} className="py-3.5 transition-colors hover:text-ink">
            오늘 하루 열지 않음
          </button>
          <button type="button" onClick={close} className="py-3.5 transition-colors hover:text-ink">
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
