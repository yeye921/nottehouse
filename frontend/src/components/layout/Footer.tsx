import Link from "next/link";
import { site } from "@/config/site";

export function Footer() {
  const { business } = site;
  const rows = [
    ["상호", business.companyName],
    ["대표자", business.representative],
    ["주소", business.address],
    ["전화", business.phone],
    ["이메일", business.email],
    ["사업자등록번호", business.registrationNumber],
    ["통신판매업 신고번호", business.mailOrderNumber],
    ["호스팅 제공자", business.hostingProvider],
  ];

  return (
    <footer className="border-t border-outline bg-ground">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 py-10">
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {site.policyLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                // 개인정보처리방침은 다른 정책과 구분되게 굵게 보이도록 안내되어 있어 굵게 둡니다.
                className={`text-xs text-ink hover:text-point ${link.href === "/privacy" ? "font-semibold" : ""}`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1 text-xs text-sub md:flex-row md:flex-wrap md:gap-x-4">
          {rows.map(([label, value]) => (
            <div key={label} className="flex gap-1.5">
              <dt className="shrink-0">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
          <li>
            <a
              href={business.businessInfoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sub underline underline-offset-2 hover:text-point"
            >
              사업자 정보 확인
            </a>
          </li>
          {business.escrowUrl && (
            <li>
              <a
                href={business.escrowUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sub underline underline-offset-2 hover:text-point"
              >
                구매안전서비스 가입 확인
              </a>
            </li>
          )}
        </ul>
      </div>
    </footer>
  );
}
