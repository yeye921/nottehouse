import { cache } from "react";
import { floorPlan, restFloorName, type ComingSoonItem } from "@/content/floors";
import { getProducts, type ProductSummary } from "@/lib/api";

export type Floor = {
  /** 층 번호. 맨 아래가 1 */
  level: number;
  name: string;
  products: ProductSummary[];
  comingSoon: ComingSoonItem[];
};

/** 화면에서 층으로 건너뛸 때 쓰는 id */
export function floorId(level: number): string {
  return `f${level}`;
}

/** 층 전체가 시작하는 자리의 id. "전체" 메뉴가 여기로 옵니다. */
export const STORE_ID = "store";

/** 상품 목록을 층으로 나눕니다. 위층부터 돌려줍니다. */
export function buildFloors(products: ProductSummary[]): Floor[] {
  const assigned = new Set(floorPlan.flatMap((plan) => plan.productIds));
  const groups = [
    ...floorPlan.map((plan) => ({
      name: plan.name,
      products: plan.productIds.flatMap((id) => products.find((product) => product.id === id) ?? []),
      comingSoon: plan.comingSoon ?? [],
    })),
    {
      name: restFloorName,
      products: products.filter((product) => !assigned.has(product.id)),
      comingSoon: [],
    },
  ].filter((group) => group.products.length + group.comingSoon.length > 0);

  return groups.map((group, index) => ({ ...group, level: groups.length - index }));
}

/** 옆 메뉴와 첫 화면이 같은 요청에서 상품 목록을 한 번만 받도록 묶어 둡니다. */
export const getFloors = cache(async () => buildFloors((await getProducts()).products));
