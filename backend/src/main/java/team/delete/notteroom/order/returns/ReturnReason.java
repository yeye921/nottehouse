package team.delete.notteroom.order.returns;

/** 고객이 고르는 반품·교환 사유 (PAY-11). 화면에 보일 이름은 프론트가 정합니다. */
public enum ReturnReason {
	/** 단순 변심 */
	CHANGED_MIND,
	/** 상품 불량 */
	DEFECTIVE,
	/** 잘못 배송 */
	WRONG_ITEM,
	/** 기타 */
	OTHER
}
