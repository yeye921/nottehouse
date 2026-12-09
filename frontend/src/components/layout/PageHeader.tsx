import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

type PageHeaderProps = {
  title: string;
  /** 있으면 제목 왼쪽에 뒤로 가기 버튼을 둡니다. */
  backHref?: string;
  backLabel?: string;
};

/** 고객 화면의 제목 줄. 뒤로 가기는 손가락으로 누르기 쉽게 44px 영역을 잡습니다. */
export function PageHeader({ title, backHref, backLabel = "뒤로 가기" }: PageHeaderProps) {
  return (
    <div className="mb-6 flex min-h-11 items-center gap-1">
      {backHref && (
        <Link
          href={backHref}
          aria-label={backLabel}
          className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-surface"
        >
          <Icon name="chevron-left" className="size-6" />
        </Link>
      )}
      <h1 className="text-xl font-semibold text-ink">{title}</h1>
    </div>
  );
}
