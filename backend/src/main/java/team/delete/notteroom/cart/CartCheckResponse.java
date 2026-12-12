package team.delete.notteroom.cart;

import java.util.List;

/** docs/api.md "장바구니 확인"의 응답 */
public record CartCheckResponse(List<Item> items, int itemsAmount, int shippingFee, int totalAmount) {

	public record Item(Long productId, Long optionId, int quantity, String productName, String optionName,
			String thumbnailUrl, int unitPrice, Integer listUnitPrice, int lineAmount, boolean madeToOrder, boolean available,
			UnavailableReason unavailableReason) {
	}

	public enum UnavailableReason {
		/** 상품 전체 또는 고른 옵션이 품절 */
		SOLD_OUT,
		/** 삭제되었거나 숨김 처리됨 */
		NOT_FOUND
	}
}
