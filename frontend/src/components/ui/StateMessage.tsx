import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";

type StateMessageProps = {
  title: string;
  description?: string;
  /** 제목 위 동그라미 안에 넣을 아이콘. 빈 화면들이 같은 모양으로 보이게 합니다. */
  icon?: IconName;
  /** 아래에 놓을 버튼이나 링크 */
  action?: ReactNode;
};

/** 빈 화면 제목 위에 두는 회색 동그라미 아이콘 */
export function StateIcon({ name }: { name: IconName }) {
  return (
    <span className="mb-2 flex size-14 items-center justify-center rounded-full bg-surface text-sub">
      <Icon name={name} className="size-6" strokeWidth={1.5} />
    </span>
  );
}

/** 결과 없음, 오류, 찾을 수 없음 같은 상태를 알리는 화면 */
export function StateMessage({ title, description, icon, action }: StateMessageProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-20 text-center">
      {icon && <StateIcon name={icon} />}
      <p className="text-lg text-ink">{title}</p>
      {description && <p className="text-sm text-sub">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
