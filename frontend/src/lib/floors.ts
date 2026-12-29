import { cache } from "react";
import { comingSoon, type ComingSoonItem } from "@/content/comingSoon";
import { getCategories, getProducts, type Category, type ProductSummary } from "@/lib/api";

export type Floor = {
  /** 층 번호. 맨 아래가 1 */
  level: number;
  categoryId: number;
  name: string;
  products: ProductSummary[];
  comingSoon: ComingSoonItem[];
};

/** 화면에서 층으로 건너뛸 때 쓰는 id */
export function floorId(level: number): string {
  return `f${level}`;
}

/** 층 전체가 시작하는 자리의 id */
export const STORE_ID = "store";

/** 카테고리 화면 주소 (P-11) */
export function categoryHref(categoryId: number): string {
  return `/products?category=${categoryId}`;
}

/**
 * 상품 목록을 카테고리 순서대로 층으로 나눕니다. 위층부터 돌려줍니다. (P-01)
 * 상품이 카테고리 여러 개에 들어 있으면 층마다 나오고, 카테고리가 없는 상품은 첫 화면에 나오지 않습니다.
 */
export function buildFloors(products: ProductSummary[], categories: Category[]): Floor[] {
  const groups = categories
    .map((category) => {
      const inCategory = products.filter((product) => product.categoryIds.includes(category.id));
      // 같은 이름의 상품이 등록되면 오픈 예정 자리는 빼서 두 번 보이지 않게 합니다.
      const names = new Set(inCategory.map((product) => product.name));
      return {
        categoryId: category.id,
        name: category.name,
        products: inCategory,
        comingSoon: (comingSoon[category.name] ?? []).filter((item) => !names.has(item.name)),
      };
    })
    .filter((group) => group.products.length + group.comingSoon.length > 0);

  return groups.map((group, index) => ({ ...group, level: groups.length - index }));
}

/** 옆 메뉴와 첫 화면이 같은 요청에서 목록을 한 번만 받도록 묶어 둡니다. */
export const getFloors = cache(async () => {
  const [{ products }, { categories }] = await Promise.all([getProducts(), getCategories()]);
  return buildFloors(products, categories);
});
