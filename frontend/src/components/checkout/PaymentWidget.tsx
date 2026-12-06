"use client";

import {
  ANONYMOUS,
  loadTossPayments,
  type TossPaymentsWidgets,
} from "@tosspayments/tosspayments-sdk";
import { useEffect, useState } from "react";

type PaymentWidgetProps = {
  /** 토스페이먼츠 결제위젯 클라이언트 키. 서버가 실행할 때 읽어 넘겨줍니다. (checkout/page.tsx) */
  clientKey: string;
  /** 화면에 보여주는 참고용 결제 금액. 실제 결제 금액은 주문 생성 응답으로 다시 맞춥니다. */
  amount: number;
  /** 결제 수단 화면이 준비되면 위젯을, 사라지면 null을 넘깁니다. */
  onReady: (widgets: TossPaymentsWidgets | null) => void;
};

const METHODS_ID = "checkout-payment-methods";
const AGREEMENT_ID = "checkout-payment-agreement";

// 화면이 연달아 두 번 그려져도(개발 모드) 위젯을 만들고 지우는 일이 겹치지 않게 차례로 실행합니다.
let queue: Promise<unknown> = Promise.resolve();

/** 토스페이먼츠 결제위젯: 결제 수단 선택과 결제 약관 (PAY-01) */
export function PaymentWidget({ clientKey, amount, onReady }: PaymentWidgetProps) {
  const [widgets, setWidgets] = useState<TossPaymentsWidgets | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!clientKey) return;
    let cancelled = false;
    let destroy: (() => Promise<unknown>) | null = null;

    queue = queue
      .then(async () => {
        if (cancelled) return;
        const tossPayments = await loadTossPayments(clientKey);
        // 지금은 비회원 주문만 있습니다. 회원 결제를 붙일 때 회원별 고객 키로 바꿉니다.
        const instance = tossPayments.widgets({ customerKey: ANONYMOUS });
        await instance.setAmount({ currency: "KRW", value: amount });
        const [methods, agreement] = await Promise.all([
          instance.renderPaymentMethods({ selector: `#${METHODS_ID}` }),
          instance.renderAgreement({ selector: `#${AGREEMENT_ID}` }),
        ]);
        destroy = () => Promise.all([methods.destroy(), agreement.destroy()]);
        if (cancelled) {
          await destroy();
          return;
        }
        setWidgets(instance);
        onReady(instance);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      onReady(null);
      queue = queue.then(() => destroy?.()).catch(() => {});
    };
    // 금액이 바뀌면 아래에서 금액만 다시 알려주므로, 위젯은 처음 한 번만 만듭니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientKey, onReady]);

  useEffect(() => {
    widgets?.setAmount({ currency: "KRW", value: amount }).catch(() => {});
  }, [widgets, amount]);

  if (!clientKey || failed) {
    return (
      <p role="alert" className="rounded-md bg-surface px-4 py-6 text-center text-sm text-danger">
        결제 수단을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.
      </p>
    );
  }

  return (
    <div>
      {!widgets && (
        <p role="status" className="rounded-md bg-surface px-4 py-6 text-center text-sm text-sub">
          결제 수단을 불러오는 중입니다.
        </p>
      )}
      <div id={METHODS_ID} />
      <div id={AGREEMENT_ID} />
    </div>
  );
}
