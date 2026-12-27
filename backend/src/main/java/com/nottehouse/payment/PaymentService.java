package com.nottehouse.payment;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.nottehouse.common.error.ApiException;
import com.nottehouse.coupon.CouponService;
import com.nottehouse.order.Order;
import com.nottehouse.order.OrderRepository;
import com.nottehouse.order.OrderService;
import com.nottehouse.order.OrderStatus;
import com.nottehouse.payment.TossPaymentsClient.Rejected;
import com.nottehouse.payment.TossPaymentsClient.Result;
import com.nottehouse.payment.TossPaymentsClient.Success;
import com.nottehouse.payment.TossPaymentsClient.TossPayment;

/**
 * 결제 승인 (docs/spec.md 7. 결제 흐름, docs/api.md 결제 승인).
 * 이 클래스에는 트랜잭션을 걸지 않습니다. 저장은 PaymentRecorder 가 단계마다 따로 합니다.
 */
@Service
public class PaymentService {

	private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

	/** 토스 오류 코드 (docs.tosspayments.com/reference/error-codes) */
	private static final String ALREADY_PROCESSED_PAYMENT = "ALREADY_PROCESSED_PAYMENT";
	private static final String ALREADY_PROCESSING_REQUEST = "ALREADY_PROCESSING_REQUEST";
	private static final String NOT_FOUND_PAYMENT = "NOT_FOUND_PAYMENT";

	private static final String GENERIC_FAILURE_MESSAGE = "결제를 승인하지 못했습니다. 다시 시도해 주세요.";

	private final OrderRepository orders;
	private final PaymentRepository payments;
	private final OrderService orderService;
	private final PaymentRecorder recorder;
	private final TossPaymentsClient toss;
	private final Duration resolveAfter;
	private final CouponService coupons;

	public PaymentService(OrderRepository orders, PaymentRepository payments, OrderService orderService,
			PaymentRecorder recorder, TossPaymentsClient toss,
			@Value("${nottehouse.payment.resolve-after}") Duration resolveAfter, CouponService coupons) {
		this.coupons = coupons;
		this.orders = orders;
		this.payments = payments;
		this.orderService = orderService;
		this.recorder = recorder;
		this.toss = toss;
		this.resolveAfter = resolveAfter;
	}

	/** memberId 는 로그인한 회원의 번호이고, 비회원이면 null 입니다. */
	public ConfirmPaymentResponse confirm(ConfirmPaymentRequest request, Long memberId) {
		if (request == null || isBlank(request.paymentKey()) || isBlank(request.orderNumber())
				|| request.amount() == null || request.paymentKey().length() > 200) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "결제 정보를 다시 확인해 주세요.");
		}
		Order order = orders.findByOrderNumber(request.orderNumber())
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "주문을 찾을 수 없습니다."));
		// 회원 주문은 그 회원만 승인할 수 있습니다. 상태를 알려주기 전에 먼저 확인합니다.
		if (order.getMemberId() != null && !order.getMemberId().equals(memberId)) {
			throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "주문한 회원으로 로그인한 뒤 다시 시도해 주세요.");
		}

		if (order.getStatus() != OrderStatus.PENDING) {
			return answerForStartedOrder(order, request.paymentKey());
		}

		// 저장해 둔 주문 금액과 전달받은 금액을 대조합니다. 다르면 토스를 부르지 않습니다. (PAY-02)
		if (request.amount() != order.getTotalAmount()) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "AMOUNT_MISMATCH", "결제 금액이 주문 금액과 달라 결제를 진행하지 않았습니다.");
		}
		// 승인 직전에 품절을 다시 확인합니다. (PAY-05)
		if (!orderService.allItemsAvailable(order.getId())) {
			recorder.failBeforeRequest(order.getId());
			throw new ApiException(HttpStatus.CONFLICT, "ITEM_UNAVAILABLE",
					"결제하는 사이에 품절된 상품이 있어 결제를 진행하지 않았습니다. 장바구니를 확인해 주세요.");
		}

		// 쿠폰이 그 사이 기간이 지나거나 중지됐는지, 탈퇴로 지워졌는지 다시 확인합니다. (PAY-06)
		if (order.getCouponName() != null && (order.getMemberCouponId() == null || !coupons.stillUsable(
				order.getMemberCouponId(), order.getItemsAmount(), order.getShippingFee()))) {
			recorder.failBeforeRequest(order.getId());
			throw couponNotUsable();
		}

		// "결제 대기"일 때만 "확인 중"으로 바꿉니다. 동시에 온 요청 중 하나만 여기를 통과합니다. (PAY-03)
		// 쿠폰 사용 처리도 여기서 함께 해, 같은 쿠폰을 쓴 다른 주문과 동시에 와도 하나만 승인됩니다.
		boolean started;
		try {
			started = recorder.begin(order.getId(), request.paymentKey(), order.getTotalAmount(),
					order.getMemberCouponId());
		}
		catch (PaymentRecorder.CouponAlreadyUsed e) {
			recorder.failBeforeRequest(order.getId());
			throw couponNotUsable();
		}
		catch (DataIntegrityViolationException e) {
			// 다른 주문에 이미 쓰인 결제 키입니다.
			throw notPayable();
		}
		if (!started) {
			// 그 사이 다른 요청이 먼저 시작했습니다. 지금 상태를 다시 읽어 답합니다.
			return answerForStartedOrder(orders.findById(order.getId()).orElseThrow(), request.paymentKey());
		}

		// 금액은 요청 값이 아니라 저장해 둔 주문 금액을 보냅니다.
		Result result = toss.confirm(request.paymentKey(), order.getOrderNumber(), order.getTotalAmount(),
				tossIdempotencyKey(order));
		return applyConfirmResult(order, request.paymentKey(), result);
	}

	/**
	 * "확인 중"으로 남은 결제를 토스 결제 조회로 확정합니다. (PAY-07)
	 * 화면의 재요청과 주기 작업(PaymentReconciler)이 함께 씁니다. 여러 번 불려도 결과는 같습니다.
	 */
	public ConfirmPaymentResponse resolve(Order order, Payment payment) {
		// 방금 보낸 승인 요청이 아직 응답을 기다리는 중일 수 있어, 일정 시간이 지난 것만 확인합니다.
		if (payment.getRequestedAt().isAfter(OffsetDateTime.now().minus(resolveAfter))) {
			return ConfirmPaymentResponse.confirming(order);
		}
		Result result = toss.lookup(payment.getPaymentKey());
		if (result instanceof Success success) {
			String status = success.payment().status();
			if (TossPayment.DONE.equals(status)) {
				return paid(order, success);
			}
			if (TossPayment.READY.equals(status) || TossPayment.IN_PROGRESS.equals(status)) {
				// 승인 요청이 토스에 닿지 않았습니다. 같은 중복 방지 키로 다시 요청합니다.
				return applyConfirmResult(order, payment.getPaymentKey(), toss.confirm(payment.getPaymentKey(),
						order.getOrderNumber(), order.getTotalAmount(), tossIdempotencyKey(order)));
			}
			if (TossPayment.WAITING_FOR_DEPOSIT.equals(status)) {
				log.error("지원하지 않는 가상계좌 결제입니다. 상점관리자에서 가상계좌를 꺼야 합니다. orderNumber={}",
						order.getOrderNumber());
				return ConfirmPaymentResponse.confirming(order);
			}
			// ABORTED, EXPIRED, CANCELED 등: 승인되지 않았거나 이미 취소된 결제
			recorder.markFailed(order.getId(), status, GENERIC_FAILURE_MESSAGE, success.rawBody());
			throw paymentFailed(GENERIC_FAILURE_MESSAGE);
		}
		if (result instanceof Rejected rejected && NOT_FOUND_PAYMENT.equals(rejected.code())) {
			recorder.markFailed(order.getId(), rejected.code(), GENERIC_FAILURE_MESSAGE, rejected.rawBody());
			throw paymentFailed(GENERIC_FAILURE_MESSAGE);
		}
		if (result instanceof Rejected rejected) {
			log.error("토스 결제 조회가 거절됐습니다. orderNumber={} code={} message={}", order.getOrderNumber(),
					rejected.code(), rejected.message());
		}
		return ConfirmPaymentResponse.confirming(order);
	}

	/** 이미 승인 처리에 들어갔거나 끝난 주문에 대한 답 */
	private ConfirmPaymentResponse answerForStartedOrder(Order order, String paymentKey) {
		Optional<Payment> payment = payments.findByOrderId(order.getId());
		if (payment.isEmpty() || !payment.get().getPaymentKey().equals(paymentKey)) {
			throw notPayable();
		}
		if (order.getStatus().isPaidOrLater()) {
			// 같은 결제 키로 다시 부른 경우(새로고침 등)에는 토스를 부르지 않고 같은 내용을 돌려줍니다.
			return ConfirmPaymentResponse.paid(order, payment.get());
		}
		if (order.getStatus() == OrderStatus.CONFIRMING) {
			return resolve(order, payment.get());
		}
		if (order.getStatus() == OrderStatus.FAILED && payment.get().getFailureMessage() != null) {
			throw paymentFailed(payment.get().getFailureMessage());
		}
		throw notPayable();
	}

	private ConfirmPaymentResponse applyConfirmResult(Order order, String paymentKey, Result result) {
		if (result instanceof Success success) {
			if (TossPayment.DONE.equals(success.payment().status())) {
				return paid(order, success);
			}
			log.error("승인 응답의 상태가 DONE 이 아닙니다. orderNumber={} status={}", order.getOrderNumber(),
					success.payment().status());
			return ConfirmPaymentResponse.confirming(order);
		}
		if (result instanceof Rejected rejected) {
			if (ALREADY_PROCESSED_PAYMENT.equals(rejected.code())) {
				// 이미 처리된 결제라는 답은 실패가 아닐 수 있습니다. 조회로 실제 상태를 확인합니다.
				if (toss.lookup(paymentKey) instanceof Success success
						&& TossPayment.DONE.equals(success.payment().status())) {
					return paid(order, success);
				}
				return ConfirmPaymentResponse.confirming(order);
			}
			if (ALREADY_PROCESSING_REQUEST.equals(rejected.code())) {
				return ConfirmPaymentResponse.confirming(order);
			}
			// 401·403 중 키 문제는 고객에게 보여줄 내용이 아니므로 일반 문구로 바꿉니다.
			String message = rejected.httpStatus() == 401 || rejected.message().isBlank() ? GENERIC_FAILURE_MESSAGE
					: rejected.message();
			if (rejected.httpStatus() == 401) {
				log.error("토스가 시크릿 키를 거절했습니다. TOSS_SECRET_KEY 를 확인해야 합니다. code={}", rejected.code());
			}
			recorder.markFailed(order.getId(), rejected.code(), message, rejected.rawBody());
			throw paymentFailed(message);
		}
		// 응답을 받지 못함: "확인 중"으로 둡니다. 나중에 조회로 확정합니다. (PAY-07)
		return ConfirmPaymentResponse.confirming(order);
	}

	private ConfirmPaymentResponse paid(Order order, Success success) {
		// 토스가 승인한 금액이 주문 금액과 다르면 결제 완료로 바꾸지 않고 "확인 중"으로 둡니다.
		// 관리자 화면의 "확인 중"에 남아, 관리자가 토스 상점관리자에서 확인합니다.
		if (success.payment().totalAmount() != order.getTotalAmount()) {
			log.error("토스 승인 금액이 주문 금액과 다릅니다. orderNumber={} orderAmount={} approvedAmount={}",
					order.getOrderNumber(), order.getTotalAmount(), success.payment().totalAmount());
			return ConfirmPaymentResponse.confirming(order);
		}
		recorder.markPaid(order.getId(), success.payment(), success.rawBody());
		return ConfirmPaymentResponse.paid(order, payments.findByOrderId(order.getId()).orElseThrow());
	}

	/** 주문마다 하나로 정해지는 값이라, 같은 주문의 승인 요청을 다시 보내도 토스는 한 번만 승인합니다. */
	private static String tossIdempotencyKey(Order order) {
		return "confirm-" + order.getOrderNumber();
	}

	private static boolean isBlank(String value) {
		return value == null || value.isBlank();
	}

	private static ApiException notPayable() {
		return new ApiException(HttpStatus.CONFLICT, "ORDER_NOT_PAYABLE", "결제할 수 없는 주문입니다. 주문서에서 다시 진행해 주세요.");
	}

	private static ApiException couponNotUsable() {
		return new ApiException(HttpStatus.CONFLICT, "COUPON_NOT_USABLE", "쓸 수 없는 쿠폰이 있어 결제를 진행하지 않았습니다. 주문서에서 다시 진행해 주세요.");
	}

	private static ApiException paymentFailed(String message) {
		return new ApiException(HttpStatus.CONFLICT, "PAYMENT_FAILED", message);
	}
}
