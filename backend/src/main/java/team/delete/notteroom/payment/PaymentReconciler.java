package team.delete.notteroom.payment;

import java.time.Duration;
import java.time.OffsetDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import team.delete.notteroom.common.error.ApiException;
import team.delete.notteroom.order.Order;
import team.delete.notteroom.order.OrderRepository;
import team.delete.notteroom.order.OrderStatus;

/**
 * "확인 중"으로 남은 주문을 주기적으로 토스에 조회해 확정합니다. (PAY-07)
 * 고객이 결과 화면을 닫아 다시 요청할 화면이 없어도 결과가 확정되게 하기 위한 작업입니다.
 */
@Component
public class PaymentReconciler {

	private static final Logger log = LoggerFactory.getLogger(PaymentReconciler.class);

	private final PaymentRepository payments;
	private final OrderRepository orders;
	private final PaymentService paymentService;
	private final Duration resolveAfter;
	private final boolean enabled;

	public PaymentReconciler(PaymentRepository payments, OrderRepository orders, PaymentService paymentService,
			@Value("${notteroom.payment.resolve-after}") Duration resolveAfter,
			@Value("${notteroom.payment.reconcile-enabled}") boolean enabled) {
		this.payments = payments;
		this.orders = orders;
		this.paymentService = paymentService;
		this.resolveAfter = resolveAfter;
		this.enabled = enabled;
	}

	@Scheduled(fixedDelayString = "${notteroom.payment.reconcile-interval}")
	void runOnSchedule() {
		if (enabled) {
			reconcile();
		}
	}

	public void reconcile() {
		OffsetDateTime before = OffsetDateTime.now().minus(resolveAfter);
		for (Payment payment : payments.findByStatusAndRequestedAtBefore(PaymentStatus.REQUESTED, before)) {
			Order order = orders.findById(payment.getOrderId()).orElseThrow();
			if (order.getStatus() != OrderStatus.CONFIRMING) {
				continue;
			}
			try {
				paymentService.resolve(order, payment);
			}
			catch (ApiException e) {
				// "결제 실패"로 확정된 경우입니다. 알려줄 화면이 없으므로 기록만 남깁니다.
				log.info("확인 중이던 주문을 결제 실패로 확정했습니다. orderNumber={} code={}", order.getOrderNumber(), e.code());
			}
			catch (RuntimeException e) {
				log.error("확인 중인 주문을 확정하지 못했습니다. orderNumber={}", order.getOrderNumber(), e);
			}
		}
	}
}
