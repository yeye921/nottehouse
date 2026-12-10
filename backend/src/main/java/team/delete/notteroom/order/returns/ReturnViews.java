package team.delete.notteroom.order.returns;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

/** 반품·교환 신청을 응답에 담는 형태 (docs/api.md 반품·교환 신청, 관리자 반품·교환 처리) */
public final class ReturnViews {

	private ReturnViews() {
	}

	public record Item(Long orderItemId, String productName, String optionName, int quantity) {
	}

	/** 고객 화면용. 사진은 장수만 보여줍니다. */
	public record Customer(Long id, ReturnType type, ReturnReason reason, String detail, ReturnStatus status,
			List<Item> items, int photoCount, String rejectReason, Integer refundAmount, OffsetDateTime requestedAt) {
	}

	/** 관리자 화면용. photos 는 관리자 사진 API 주소입니다. */
	public record Admin(Long id, ReturnType type, ReturnReason reason, String detail, ReturnStatus status,
			List<Item> items, List<String> photos, String rejectReason, Integer refundAmount,
			OffsetDateTime requestedAt, OffsetDateTime collectingAt, OffsetDateTime completedAt,
			OffsetDateTime rejectedAt) {
	}

	/** 관리자 주문 목록에 보이는 처리 중인 신청 */
	public record Open(ReturnType type, ReturnStatus status) {
	}

	/**
	 * 고객 주문 조회에 더하는 값.
	 * returnableQuantities: 주문 상품 번호 → 더 신청할 수 있는 수량. returnable: 지금 신청할 수 있는지
	 */
	public record CustomerSummary(List<Customer> returns, Map<Long, Integer> returnableQuantities,
			boolean returnable) {
	}
}
