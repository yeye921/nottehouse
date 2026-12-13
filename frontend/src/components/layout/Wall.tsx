import type { ReactNode } from "react";

/**
 * 안쪽 화면의 흰 벽. 첫 화면의 집 벽과 같은 자리(좁은 화면 포함)에 두어 화면을 옮겨도 벽이 같은 자리에 있습니다.
 * 집이 아니라 좌우 선 없이 흰 바탕만 둡니다. 첫 화면은 지붕과 벽을 스스로 그려서 이 틀을 쓰지 않습니다.
 * 폰에서는 화면이 좁아 양옆 회색 여백 없이 흰 바탕을 끝까지 채웁니다.
 */
export function Wall({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-wide flex-1 flex-col md:px-4 lg:px-6">
      <div className="flex flex-1 flex-col bg-white md:mx-[5%]">{children}</div>
    </div>
  );
}
