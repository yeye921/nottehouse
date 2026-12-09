"use client";

import { useEffect, useState } from "react";
import { socialLoginUrl, type MemberProvider, type SocialProvider } from "@/lib/api";
import { cn } from "@/lib/cn";
import { readLastLogin } from "@/lib/member";

const buttonBase =
  "relative inline-flex h-13 w-full items-center justify-center gap-2 rounded-md text-base font-medium " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point";

const providers: { key: SocialProvider; provider: MemberProvider; label: string; className: string }[] = [
  { key: "kakao", provider: "KAKAO", label: "카카오로 시작하기", className: "bg-kakao text-kakao-ink" },
  { key: "naver", provider: "NAVER", label: "네이버로 시작하기", className: "bg-naver text-white" },
];

function ProviderMark({ provider }: { provider: SocialProvider }) {
  // 각 회사 로그인 버튼 규정의 심볼을 단순하게 그린 것입니다.
  if (provider === "kakao") {
    return (
      <svg aria-hidden viewBox="0 0 18 18" className="size-4.5" fill="currentColor">
        <path d="M9 1.5C4.6 1.5 1 4.3 1 7.8c0 2.2 1.5 4.2 3.7 5.3l-.9 3.3c-.1.3.3.5.5.3l3.9-2.6c.3 0 .5.1.8.1 4.4 0 8-2.8 8-6.3S13.4 1.5 9 1.5z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
      <path d="M10.85 8.56 4.97 0H0v16h5.15V7.44L11.03 16H16V0h-5.15z" />
    </svg>
  );
}

/** 카카오·네이버 로그인 버튼 (M-08, M-09). 최근 로그인한 방법에는 표시를 붙입니다. (M-11) */
export function SocialLoginButtons({ next }: { next: string }) {
  const [last, setLast] = useState<MemberProvider | null>(null);

  useEffect(() => {
    // 저장소는 브라우저에만 있어 화면을 그린 뒤에 읽습니다.
    setLast(readLastLogin());
  }, []);

  return (
    <div className="flex flex-col gap-2">
      {providers.map((item) => (
        <a key={item.key} href={socialLoginUrl(item.key, next)} className={cn(buttonBase, item.className)}>
          <ProviderMark provider={item.key} />
          {item.label}
          {last === item.provider && <RecentBadge />}
        </a>
      ))}
    </div>
  );
}

/** "최근 로그인" 말풍선 */
export function RecentBadge() {
  return (
    <span className="absolute -top-2 right-3 rounded-full border border-line bg-white px-2 py-0.5 text-xs font-medium text-point">
      최근 로그인
    </span>
  );
}
