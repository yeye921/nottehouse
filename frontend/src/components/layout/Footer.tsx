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
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 py-10">
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {site.policyLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="text-xs text-ink hover:text-point">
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
      </div>
    </footer>
  );
}
