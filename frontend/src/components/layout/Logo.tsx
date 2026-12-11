import Link from "next/link";
import { site } from "@/config/site";

/** 임시 글자 로고. 로고가 확정되면 이 부품만 바꿉니다. */
export function Logo() {
  return (
    <Link
      href="/"
      aria-label={`${site.brandName} 첫 화면`}
      className="font-display text-lg leading-none tracking-tight text-ink md:text-xl"
    >
      {site.logoText}
    </Link>
  );
}
