import type { ReactNode } from "react";

/**
 * 안쪽 화면의 바탕. 화면 폭 전체를 흰색으로 채우고, 내용은 첫 화면의 집 벽과 같은 자리(폭)에 둡니다.
 * 회색 바탕 위의 집은 첫 화면에만 두고, 안쪽 화면은 경계가 보이지 않게 합니다. (docs/design.md)
 */
export function Wall({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <div className="mx-auto flex w-full max-w-wide flex-1 flex-col md:px-4 lg:px-6">
        <div className="flex flex-1 flex-col md:mx-[5%]">{children}</div>
      </div>
    </div>
  );
}
