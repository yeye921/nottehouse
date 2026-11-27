"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { checkoutReturnPath } from "@/lib/checkout/session";

/** 결제창에서 실패하거나 취소했을 때 토스가 보내는 화면 (PAY-08) */
export function PaymentFailure() {
  const router = useRouter();
  const params = useSearchParams();
  const canceled = params.get("code") === "PAY_PROCESS_CANCELED";

  return (
    <StateMessage
      title={canceled ? "결제를 취소했습니다." : "결제하지 못했습니다."}
      description={
        canceled
          ? "주문서로 돌아가 다시 결제할 수 있습니다."
          : (params.get("message") ?? "잠시 후 다시 시도해 주세요.")
      }
      action={<Button onClick={() => router.push(checkoutReturnPath())}>주문서로 돌아가기</Button>}
    />
  );
}
