import Link from "next/link";
import { site } from "@/config/site";

/** 임시 글자 로고. 로고가 확정되면 이 부품만 바꿉니다. */
export function Logo() {
  return (
    <Link
      href="/"
      aria-label={`${site.brandName} 첫 화면`}
      // 소문자 로고는 글자 몸통이 아래쪽에 몰려 있어, 옆의 메뉴 아이콘과 눈으로 보기에 가운데가 맞도록 조금 올립니다.
      className="-translate-y-0.5 font-display text-lead font-medium leading-none tracking-tight text-ink md:text-[1.5rem]"
    >
      {site.logoText}
    </Link>
  );
}
