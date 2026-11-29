package team.delete.notteroom.order;

/** docs/spec.md 9. 주문 상태 */
public enum OrderStatus {
	/** 결제 대기. 주문 생성 직후 */
	PENDING,
	/** 확인 중. 토스에 승인을 요청했고 결과를 아직 확정하지 못함 */
	CONFIRMING,
	/** 결제 완료 */
	PAID,
	/** 제작·배송 준비 중 */
	PREPARING,
	/** 발송 완료 */
	SHIPPED,
	/** 취소 처리 중 */
	CANCEL_REQUESTED,
	/** 주문 취소 */
	CANCELED,
	/** 결제 실패 */
	FAILED;

	/** 결제가 승인된 뒤의 상태인지 */
	public boolean isPaidOrLater() {
		return this == PAID || this == PREPARING || this == SHIPPED || this == CANCEL_REQUESTED || this == CANCELED;
	}
}
