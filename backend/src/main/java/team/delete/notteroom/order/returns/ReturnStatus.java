package team.delete.notteroom.order.returns;

import java.util.Set;

/** 반품·교환 신청의 진행 상황 (PAY-12) */
public enum ReturnStatus {
	/** 접수됨 */
	REQUESTED,
	/** 회수 진행 중 */
	COLLECTING,
	/** 완료 */
	COMPLETED,
	/** 거절됨 */
	REJECTED;

	/** 처리 중인 상태. 주문마다 하나만 있을 수 있습니다. */
	public static final Set<ReturnStatus> OPEN = Set.of(REQUESTED, COLLECTING);
}
