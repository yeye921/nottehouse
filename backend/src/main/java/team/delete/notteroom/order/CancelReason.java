package team.delete.notteroom.order;

/** 고객이 고르는 취소 사유 (PAY-09). 화면에 보일 이름은 프론트가 정합니다. */
public enum CancelReason {
	/** 단순 변심 */
	CHANGED_MIND,
	/** 옵션·수량을 잘못 골랐어요 */
	WRONG_OPTION,
	/** 배송 정보를 잘못 입력했어요 */
	WRONG_SHIPPING_INFO,
	/** 기타 */
	OTHER
}
