import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

type PageHeaderProps = {
  title: string;
  /** 있으면 왼쪽에 뒤로 가기 버튼을 두고 제목을 가운데에 놓습니다. */
  backHref?: string;
  backLabel?: string;
};

/** 고객 화면의 제목 줄. 뒤로 가기는 손가락으로 누르기 쉽게 44px 영역을 잡습니다. */
export function PageHeader({ title, backHref, backLabel = "뒤로 가기" }: PageHeaderProps) {
  if (!backHref) {
    return <h1 className="mb-5 text-xl font-semibold text-ink">{title}</h1>;
  }
  return (
    <div className="relative mb-4 flex h-11 items-center justify-center">
      <Link
        href={backHref}
        aria-label={backLabel}
        className="absolute -left-3 flex size-11 items-center justify-center rounded-full text-ink hover:bg-surface"
      >
        <Icon name="chevron-left" className="size-6" />
      </Link>
      <h1 className="text-base font-semibold text-ink">{title}</h1>
    </div>
  );
}
