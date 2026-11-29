import Link from "next/link";
import { site } from "@/config/site";

/** 임시 글자 로고. 로고가 확정되면 이 부품만 바꿉니다. */
export function Logo() {
  return (
    <Link
      href="/"
      aria-label={`${site.brandName} 첫 화면`}
      className="text-lg font-semibold tracking-tight text-ink"
    >
      {site.logoText}
    </Link>
  );
}
