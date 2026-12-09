package team.delete.notteroom.order.lookup;

import java.time.OffsetDateTime;
import java.util.List;

import team.delete.notteroom.order.OrderStatus;

public record MemberOrderListResponse(List<Summary> orders) {

	public record Summary(String orderNumber, OrderStatus status, OffsetDateTime orderedAt, String orderName,
			int totalAmount, String thumbnailUrl) {
	}
}
