package team.delete.notteroom.payment;

/** docs/api.md "결제 승인"의 요청. 토스가 성공 페이지에 붙여 준 세 값입니다. */
public record ConfirmPaymentRequest(String paymentKey, String orderNumber, Integer amount) {
}
