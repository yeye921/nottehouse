import { getShippingSetting } from "@/lib/api";
import { formatPrice } from "@/lib/format";

/** 머리말 위의 무료배송 안내 띠. 기준 금액은 관리자 설정을 그대로 씁니다. (A-12) */
export async function FreeShippingBar() {
  const setting = await getShippingSetting().catch(() => null);
  // 설정을 못 받아 오면 틀린 금액을 보여주지 않도록 띠를 숨깁니다.
  if (!setting) return null;

  const text =
    setting.shippingFee === 0 || setting.freeShippingThreshold === 0
      ? "전 상품 무료배송"
      : `${formatPrice(setting.freeShippingThreshold)} 이상 구매 시 무료배송`;

  return <FreeShippingBarFrame>{text}</FreeShippingBarFrame>;
}

/** 불러오는 동안 화면이 밀리지 않게 같은 높이의 빈 띠를 둡니다. */
export function FreeShippingBarFrame({ children }: { children?: React.ReactNode }) {
  return (
    <p className="flex h-8 items-center justify-center bg-ink text-xs text-white">{children}</p>
  );
}
