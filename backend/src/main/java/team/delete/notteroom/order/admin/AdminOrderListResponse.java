package team.delete.notteroom.order.admin;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import team.delete.notteroom.order.OrderStatus;
import team.delete.notteroom.order.returns.ReturnViews;

/** docs/api.md "관리자 주문 목록"의 응답 */
public record AdminOrderListResponse(List<Item> orders, int page, int totalPages, long totalCount,
		Map<OrderStatus, Long> counts, long openReturnCount) {

	/** openReturn: 처리 중인 반품·교환 신청. 없으면 null */
	public record Item(String orderNumber, OrderStatus status, OffsetDateTime orderedAt, String ordererName,
			String orderName, int totalAmount, ReturnViews.Open openReturn) {
	}
}
