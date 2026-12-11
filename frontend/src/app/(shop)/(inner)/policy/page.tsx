import type { Metadata } from "next";
import { Suspense } from "react";
import { PolicyView } from "@/components/policy/PolicyView";
import { site } from "@/config/site";
import { shippingPolicy } from "@/content/policies";
import { getShippingSetting } from "@/lib/api";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: `배송·교환·반품 안내 | ${site.brandName}`,
};

export default function ShippingPolicyPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 md:py-10">
      <Suspense fallback={<PolicyView document={shippingPolicy("불러오는 중")} />}>
        <ShippingPolicy />
      </Suspense>
    </main>
  );
}

/** 배송비는 관리자 설정(A-12)을 바꾸면 바로 따라가게 서버에서 받아 넣습니다. */
async function ShippingPolicy() {
  let feeText: string;
  try {
    const setting = await getShippingSetting();
    feeText = `${formatPrice(setting.shippingFee)}, 상품 금액 ${formatPrice(setting.freeShippingThreshold)} 이상이면 무료`;
  } catch {
    feeText = "주문서에서 확인할 수 있습니다";
  }
  return <PolicyView document={shippingPolicy(feeText)} />;
}
