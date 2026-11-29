package team.delete.notteroom.product;

public enum ProductStatus {
	/** 판매 중 */
	ON_SALE,
	/** 상품 전체 품절. 목록과 상세에는 보이지만 살 수 없습니다. */
	SOLD_OUT,
	/** 숨김. 어떤 응답에도 나오지 않습니다. */
	HIDDEN
}
