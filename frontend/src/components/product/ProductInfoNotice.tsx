import { Icon } from "@/components/ui/Icon";
import type { InfoNoticeItem } from "@/lib/api";

/** 상품 정보 고시 (P-09). 항목이 없으면 그리지 않습니다. */
// 프론트가 백엔드보다 먼저 배포돼 칸이 없어도 상세 화면이 깨지지 않게 비어 있는 것으로 봅니다.
export function ProductInfoNotice({ items }: { items: InfoNoticeItem[] | undefined }) {
  if (!items?.length) return null;

  return (
    <details className="group border-y border-line md:mx-auto md:w-full md:max-w-3xl">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        상품 정보 고시
        <Icon name="chevron-down" className="size-4 text-sub transition-transform group-open:rotate-180" />
      </summary>
      <dl className="flex flex-col border-t border-line py-2">
        {items.map((item, index) => (
          <div key={index} className="flex gap-4 py-2 text-xs">
            <dt className="w-28 shrink-0 text-sub">{item.label}</dt>
            <dd className="min-w-0 flex-1 whitespace-pre-line break-words text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
