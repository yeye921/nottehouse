package team.delete.notteroom.order.lookup;

import java.time.OffsetDateTime;
import java.util.List;

import team.delete.notteroom.order.CancelReason;
import team.delete.notteroom.order.OrderStatus;

/** docs/api.md "주문 조회"의 응답 */
public record OrderLookupResponse(String orderNumber, OrderStatus status, OffsetDateTime orderedAt, String orderName,
		boolean madeToOrder, List<Item> items, int itemsAmount, int couponDiscount, int shippingFee, int totalAmount,
		String paymentMethod, Shipping shipping, String courier, String trackingNumber, OffsetDateTime shippedAt,
		CancelReason cancelReason, String cancelReasonDetail, OffsetDateTime cancelRequestedAt, boolean cancelable) {

	/** thumbnailUrl: 그 상품의 지금 대표 사진. 사진이 없거나 상품이 지워졌으면 null */
	public record Item(Long productId, String productName, String optionName, int unitPrice, int quantity,
			int lineAmount, String thumbnailUrl) {
	}

	public record Shipping(String recipientName, String recipientPhone, String postalCode, String address1,
			String address2, String memo) {
	}
}
