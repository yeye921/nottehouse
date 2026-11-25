"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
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
  );
}
