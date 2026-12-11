import type { ReactNode } from "react";

/**
 * 안쪽 화면의 흰 벽. 첫 화면의 집 벽과 같은 자리(좁은 화면 포함)에 두어 화면을 옮겨도 벽이 같은 자리에 있습니다.
 * 첫 화면은 지붕과 벽을 스스로 그려서 이 틀을 쓰지 않습니다.
 */
export function Wall({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-wide flex-1 flex-col px-4 lg:px-6">
      <div className="-mb-px mx-[5%] flex flex-1 flex-col border-x border-outline bg-white">{children}</div>
    </div>
  );
}
