package team.delete.notteroom.order;

import java.util.List;

/** docs/api.md "주문 생성"의 요청. 금액은 받지 않습니다. 값 검사는 OrderService가 합니다. */
public record CreateOrderRequest(String idempotencyKey, List<Item> items, Orderer orderer, Shipping shipping,
		Long memberCouponId, Agreements agreements) {

	public record Item(Long productId, Long optionId, Integer quantity) {
	}

	public record Orderer(String name, String phone, String email) {
	}

	public record Shipping(String recipientName, String recipientPhone, String postalCode, String address1,
			String address2, String memo) {
	}

	public record Agreements(Boolean orderConfirm, Boolean guestPrivacy) {
	}
}
