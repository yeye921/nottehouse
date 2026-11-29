package team.delete.notteroom.payment;

import java.time.OffsetDateTime;
import java.time.ZoneId;

import team.delete.notteroom.order.Order;

/** docs/api.md "결제 승인"의 응답 */
public record ConfirmPaymentResponse(String orderNumber, Status status, String orderName, int totalAmount,
		String paymentMethod, OffsetDateTime approvedAt, boolean madeToOrder) {

	private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

	public enum Status {
		PAID, CONFIRMING
	}

	static ConfirmPaymentResponse paid(Order order, Payment payment) {
		OffsetDateTime approvedAt = payment.getApprovedAt() == null ? null
				: payment.getApprovedAt().atZoneSameInstant(ZONE).toOffsetDateTime();
		return new ConfirmPaymentResponse(order.getOrderNumber(), Status.PAID, order.getOrderName(),
				order.getTotalAmount(), payment.getMethod(), approvedAt, order.isMadeToOrder());
	}

	static ConfirmPaymentResponse confirming(Order order) {
		return new ConfirmPaymentResponse(order.getOrderNumber(), Status.CONFIRMING, order.getOrderName(),
				order.getTotalAmount(), null, null, order.isMadeToOrder());
	}
}
