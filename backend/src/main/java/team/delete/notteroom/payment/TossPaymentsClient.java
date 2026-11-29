package team.delete.notteroom.payment;

import java.time.OffsetDateTime;

/**
 * 토스페이먼츠 서버 API. 실제 호출은 TossPaymentsRestClient 가 하고, 테스트에서는 가짜로 바꿔 끼웁니다.
 * 필드와 상태 값은 토스 API 레퍼런스(docs.tosspayments.com/reference)의 Payment 객체를 따릅니다.
 */
public interface TossPaymentsClient {

	/** 결제 승인. 같은 idempotencyKey 로 다시 보내면 토스가 처음 응답을 그대로 돌려줍니다. */
	Result confirm(String paymentKey, String orderId, int amount, String idempotencyKey);

	/** 결제 조회 */
	Result lookup(String paymentKey);

	sealed interface Result permits Success, Rejected, Unknown {
	}

	/** 토스가 Payment 객체로 응답함 */
	record Success(TossPayment payment, String rawBody) implements Result {
	}

	/** 토스가 오류 객체(code, message)로 거절함. 결과가 분명한 경우입니다. */
	record Rejected(int httpStatus, String code, String message, String rawBody) implements Result {
	}

	/** 응답을 받지 못했거나 토스 쪽 오류라 결과를 알 수 없음 */
	record Unknown(String reason) implements Result {
	}

	/** Payment 객체에서 쓰는 값만 꺼낸 것 */
	record TossPayment(String status, String method, int totalAmount, OffsetDateTime approvedAt) {

		public static final String READY = "READY";
		public static final String IN_PROGRESS = "IN_PROGRESS";
		public static final String WAITING_FOR_DEPOSIT = "WAITING_FOR_DEPOSIT";
		public static final String DONE = "DONE";
	}
}
