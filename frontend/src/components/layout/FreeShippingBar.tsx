import { getShippingSetting } from "@/lib/api";
import { formatPrice } from "@/lib/format";

/** 옆 메뉴 맨 아래의 무료배송 안내. 기준 금액은 관리자 설정을 그대로 씁니다. (P-08, A-12) */
export async function FreeShippingBar() {
  const setting = await getShippingSetting().catch(() => null);
  // 설정을 못 받아 오면 틀린 금액을 보여주지 않도록 안내를 비웁니다.
  if (!setting) return null;

  return setting.shippingFee === 0 || setting.freeShippingThreshold === 0
    ? "전 상품 무료배송"
    : `${formatPrice(setting.freeShippingThreshold)} 이상 구매 시 무료배송`;
}
