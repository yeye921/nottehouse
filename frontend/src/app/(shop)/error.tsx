"use client";

import { useEffect } from "react";
import { Footer } from "@/components/layout/Footer";
import { TopBar } from "@/components/layout/Header";
import { Wall } from "@/components/layout/Wall";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // 이 화면은 안쪽 화면의 레이아웃까지 바꿔 끼우므로 머리말과 벽을 직접 그립니다.
  return (
    <>
      <TopBar />
      <Wall>
        <main className="flex flex-1 flex-col">
          <StateMessage
            title="화면을 불러오지 못했습니다."
            description="잠시 후 다시 시도해 주세요."
            action={
              <Button variant="secondary" onClick={() => retry()}>
                다시 시도
              </Button>
            }
          />
        </main>
      </Wall>
      <Footer />
    </>
  );
}
