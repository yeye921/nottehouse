"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";

/** 서버가 받는 검색어 최대 길이 (docs/api.md 상품 목록) */
const MAX_KEYWORD_LENGTH = 50;

/**
 * 머리말의 돋보기. 누르면 화면 맨 위에 검색창이 열리고, 상품 이름으로 찾은 결과를 전체 상품 화면에 보여줍니다. (P-12)
 */
export function SearchButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const q = keyword.trim();
    if (!q) return;
    setOpen(false);
    router.push(`/products?q=${encodeURIComponent(q)}`);
  };

  return (
    <>
      <button
        type="button"
        aria-label="상품 검색"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex size-10 items-center justify-center transition-colors hover:text-sub"
      >
        <Icon name="search" className="size-5 md:size-5.5" />
      </button>
      {/* 머리말은 고정된 낮은 층(z-10)이라, 그 안에 두면 열린 옆 메뉴(z-30)에 가려집니다. 그래서 문서 맨 끝에 그립니다. */}
      {open && createPortal(
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="상품 검색">
          <div aria-hidden className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} />
          <form
            role="search"
            onSubmit={submit}
            className="relative border-b border-line bg-white px-4 pb-4 pt-5 md:px-8 md:pb-7 md:pt-8"
          >
            {/* PC는 화면이 넓어 입력칸이 왼쪽 끝에 붙어 보이므로 가운데에 모읍니다. */}
            <div className="mr-10 flex items-center gap-3 border-b border-line pb-2 md:mx-auto md:max-w-2xl md:gap-3.5 md:pb-1">
              <Icon name="search" className="size-5 text-sub" />
              <input
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                value={keyword}
                maxLength={MAX_KEYWORD_LENGTH}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="상품 이름으로 찾기"
                aria-label="검색어"
                className="h-10 min-w-0 flex-1 bg-transparent text-base text-ink tracking-normal placeholder:text-mute focus:outline-none md:text-lg"
              />
              <button
                type="button"
                aria-label="검색 닫기"
                onClick={() => setOpen(false)}
                className="absolute right-2 top-5 flex size-10 items-center justify-center text-sub hover:text-ink md:right-6 md:top-4"
              >
                <Icon name="close" className="size-5" />
              </button>
            </div>
          </form>
        </div>,
        document.body,
      )}
    </>
  );
}
