import type { ReactNode } from "react";

type StateMessageProps = {
  title: string;
  description?: string;
  /** 아래에 놓을 버튼이나 링크 */
  action?: ReactNode;
};

/** 결과 없음, 오류, 찾을 수 없음 같은 상태를 알리는 화면 */
export function StateMessage({ title, description, action }: StateMessageProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-20 text-center">
      <p className="text-lg text-ink">{title}</p>
      {description && <p className="text-sm text-sub">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
