package team.delete.notteroom.payment;

public enum PaymentStatus {
	/** 토스에 승인을 요청함. 결과를 아직 확정하지 못함 */
	REQUESTED,
	/** 승인됨 */
	DONE,
	/** 승인되지 않음 */
	FAILED
}
