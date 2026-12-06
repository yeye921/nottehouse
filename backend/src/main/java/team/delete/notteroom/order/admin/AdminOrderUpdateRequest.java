package team.delete.notteroom.order.admin;

/** docs/api.md "관리자 주문 상태·송장 변경"의 요청. 바꿀 칸만 보냅니다. */
public record AdminOrderUpdateRequest(String status, String courier, String trackingNumber) {
}
