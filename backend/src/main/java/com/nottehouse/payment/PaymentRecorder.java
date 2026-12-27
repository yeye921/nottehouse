package com.nottehouse.payment;

import java.time.OffsetDateTime;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.nottehouse.coupon.MemberCouponRepository;
import com.nottehouse.order.OrderRepository;
import com.nottehouse.order.OrderStatus;
import com.nottehouse.payment.TossPaymentsClient.TossPayment;

/**
 * 주문 상태와 결제 기록을 함께 바꾸는 짧은 트랜잭션들입니다.
 * 토스 호출은 트랜잭션 밖에서 하므로(응답을 기다리는 동안 DB 연결을 잡지 않도록) 단계마다 따로 저장합니다.
 * 모든 변경은 "주문이 지금 이 상태일 때만"이라는 조건을 걸어, 두 번 실행돼도 한 번만 반영됩니다.
 */
@Component
public class PaymentRecorder {

	private final OrderRepository orders;
	private final PaymentRepository payments;
	private final MemberCouponRepository memberCoupons;

	public PaymentRecorder(OrderRepository orders, PaymentRepository payments, MemberCouponRepository memberCoupons) {
		this.orders = orders;
		this.payments = payments;
		this.memberCoupons = memberCoupons;
	}

	/** 승인 직전에 쿠폰이 이미 다른 주문에 쓰여 있었습니다. begin 의 변경을 모두 되돌리려고 던집니다. */
	static class CouponAlreadyUsed extends RuntimeException {
	}

	/**
	 * "결제 대기" 주문을 "확인 중"으로 바꾸고 승인 요청 기록을 남깁니다. (PAY-03)
	 * 쿠폰을 쓴 주문이면 쿠폰도 같은 트랜잭션에서 사용 처리합니다. (PAY-06)
	 * 이미 다른 상태라 바꾸지 못했으면 false 를, 쿠폰이 이미 쓰였으면 CouponAlreadyUsed 를 던집니다.
	 */
	@Transactional
	public boolean begin(Long orderId, String paymentKey, int amount, Long memberCouponId) {
		if (orders.changeStatus(orderId, OrderStatus.PENDING, OrderStatus.CONFIRMING) == 0) {
			return false;
		}
		if (memberCouponId != null && memberCoupons.markUsed(memberCouponId, orderId, OffsetDateTime.now()) == 0) {
			throw new CouponAlreadyUsed();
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

	/** 승인 실패: "확인 중" → "결제 실패". 이 주문이 쓴 쿠폰은 미사용으로 되돌립니다. (PAY-08, PAY-06) */
	@Transactional
	public void markFailed(Long orderId, String failureCode, String failureMessage, String rawResponse) {
		if (orders.changeStatus(orderId, OrderStatus.CONFIRMING, OrderStatus.FAILED) == 1) {
			payments.findByOrderId(orderId).orElseThrow().markFailed(failureCode, failureMessage, rawResponse);
			memberCoupons.releaseByOrder(orderId);
		}
	}

	/** 승인을 요청하기 전에 품절·쓸 수 없는 쿠폰을 발견한 경우: "결제 대기" → "결제 실패". 쿠폰은 아직 쓰이지 않았습니다. */
	@Transactional
	public void failBeforeRequest(Long orderId) {
		orders.changeStatus(orderId, OrderStatus.PENDING, OrderStatus.FAILED);
	}
}
