package team.delete.notteroom.order.admin;

import java.time.OffsetDateTime;
import java.util.List;

import team.delete.notteroom.order.CancelReason;
import team.delete.notteroom.order.Order;
import team.delete.notteroom.order.OrderStatus;
import team.delete.notteroom.order.returns.ReturnViews;

/** docs/api.md "관리자 주문 상세"의 응답 */
public record AdminOrderDetailResponse(String orderNumber, OrderStatus status, OffsetDateTime orderedAt,
		String orderName, boolean madeToOrder, Order.Orderer orderer, Order.Shipping shipping, List<Item> items,
		int itemsAmount, int couponDiscount, int shippingFee, int totalAmount, Payment payment, String courier,
		String trackingNumber, OffsetDateTime shippedAt, CancelReason cancelReason, String cancelReasonDetail,
		OffsetDateTime cancelRequestedAt, OffsetDateTime canceledAt, List<ReturnViews.Admin> returns) {

	public record Item(Long orderItemId, Long productId, String productName, String optionName, int unitPrice,
			int quantity, int lineAmount) {
	}

	public record Payment(String method, OffsetDateTime approvedAt, String paymentKey) {
	}
}
