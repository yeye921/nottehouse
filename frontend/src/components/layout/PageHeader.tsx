import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

type PageHeaderProps = {
  title: string;
  /** 있으면 뒤로 가기를 둡니다. 좁은 화면은 왼쪽 화살표, 넓은 화면은 제목 위의 경로입니다. */
  backHref?: string;
  backLabel?: string;
  /** 넓은 화면의 경로에 보일 앞 화면 이름 (예: 마이페이지) */
  backText?: string;
};

/** 고객 화면의 제목 줄. 뒤로 가기는 손가락으로 누르기 쉽게 44px 영역을 잡습니다. */
export function PageHeader({ title, backHref, backLabel = "뒤로 가기", backText }: PageHeaderProps) {
  if (!backHref) {
    return <h1 className="mb-5 text-xl font-semibold text-ink md:mb-8 md:text-2xl">{title}</h1>;
  }
  return (
    <div className="relative mb-4 flex h-11 items-center justify-center md:mb-8 md:h-auto md:flex-col md:items-start md:gap-2">
      <Link
        href={backHref}
        aria-label={backLabel}
        className="absolute -left-3 flex size-11 items-center justify-center rounded-full text-ink hover:bg-surface md:hidden"
      >
        <Icon name="chevron-left" className="size-6" />
      </Link>
      <nav aria-label="경로" className="hidden items-center gap-1 text-sm text-sub md:flex">
        <Link href={backHref} className="hover:text-ink hover:underline hover:underline-offset-2">
          {backText ?? backLabel}
        </Link>
        <Icon name="chevron-right" className="size-3.5 text-mute" />
        <span className="text-ink">{title}</span>
      </nav>
      <h1 className="text-base font-semibold text-ink md:text-2xl">{title}</h1>
    </div>
  );
}
