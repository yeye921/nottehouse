import Link from "next/link";
import { site } from "@/config/site";

/** ground: 첫 화면처럼 집이 땅 위에 서 있는 화면이면 위에 진한 땅 선을, 다른 화면은 옅은 선을 긋습니다. */
export function Footer({ ground = false }: { ground?: boolean }) {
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
    // 안쪽 글은 집의 벽과 같은 자리에서 시작하게 같은 틀을 씁니다.
    <footer className={`border-t bg-white ${ground ? "border-outline" : "border-line"}`}>
      <div className="mx-auto w-full max-w-wide md:px-4 lg:px-6">
        <div className="flex flex-col gap-4 px-4 py-10 md:mx-[5%] md:px-8">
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
          {(business.businessInfoUrl || business.escrowUrl) && (
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
              {business.businessInfoUrl && (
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
              )}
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
          )}
        </div>
      </div>
    </footer>
  );
}
