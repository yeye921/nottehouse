package team.delete.notteroom.payment;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import team.delete.notteroom.order.OrderRepository;
import team.delete.notteroom.order.OrderStatus;
import team.delete.notteroom.payment.TossPaymentsClient.TossPayment;

/**
 * 주문 상태와 결제 기록을 함께 바꾸는 짧은 트랜잭션들입니다.
 * 토스 호출은 트랜잭션 밖에서 하므로(응답을 기다리는 동안 DB 연결을 잡지 않도록) 단계마다 따로 저장합니다.
 * 모든 변경은 "주문이 지금 이 상태일 때만"이라는 조건을 걸어, 두 번 실행돼도 한 번만 반영됩니다.
 */
@Component
public class PaymentRecorder {

	private final OrderRepository orders;
	private final PaymentRepository payments;

	public PaymentRecorder(OrderRepository orders, PaymentRepository payments) {
		this.orders = orders;
		this.payments = payments;
	}

	/**
	 * "결제 대기" 주문을 "확인 중"으로 바꾸고 승인 요청 기록을 남깁니다. (PAY-03)
	 * 이미 다른 상태라 바꾸지 못했으면 false 를 돌려줍니다.
	 */
	@Transactional
	public boolean begin(Long orderId, String paymentKey, int amount) {
		if (orders.changeStatus(orderId, OrderStatus.PENDING, OrderStatus.CONFIRMING) == 0) {
			return false;
		}
		payments.save(new Payment(orderId, paymentKey, amount));
		return true;
	}

	/** 승인 성공: "확인 중" → "결제 완료" */
	@Transactional
	public void markPaid(Long orderId, TossPayment tossPayment, String rawResponse) {
		if (orders.changeStatus(orderId, OrderStatus.CONFIRMING, OrderStatus.PAID) == 1) {
			payments.findByOrderId(orderId).orElseThrow()
					.markDone(tossPayment.method(), tossPayment.approvedAt(), rawResponse);
		}
	}

	/** 승인 실패: "확인 중" → "결제 실패" (PAY-08) */
	@Transactional
	public void markFailed(Long orderId, String failureCode, String failureMessage, String rawResponse) {
		if (orders.changeStatus(orderId, OrderStatus.CONFIRMING, OrderStatus.FAILED) == 1) {
			payments.findByOrderId(orderId).orElseThrow().markFailed(failureCode, failureMessage, rawResponse);
		}
	}

	/** 승인을 요청하기 전에 품절을 발견한 경우: "결제 대기" → "결제 실패" */
	@Transactional
	public void failBeforeRequest(Long orderId) {
		orders.changeStatus(orderId, OrderStatus.PENDING, OrderStatus.FAILED);
	}
}
