package team.delete.notteroom.payment;

import java.time.OffsetDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 주문 하나의 결제 시도. 주문당 하나만 있습니다. */
@Entity
@Table(name = "payment")
public class Payment {

	private static final int MAX_FAILURE_MESSAGE_LENGTH = 500;

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private Long orderId;
	private String paymentKey;
	private int amount;

	@Enumerated(EnumType.STRING)
	private PaymentStatus status;

	private String method;
	private OffsetDateTime requestedAt;
	private OffsetDateTime approvedAt;
	private String failureCode;
	private String failureMessage;
	private String rawResponse;

	protected Payment() {
	}

	/** 토스에 승인을 요청하기 직전에 남기는 기록 */
	public Payment(Long orderId, String paymentKey, int amount) {
		this.orderId = orderId;
		this.paymentKey = paymentKey;
		this.amount = amount;
		this.status = PaymentStatus.REQUESTED;
		this.requestedAt = OffsetDateTime.now();
	}

	void markDone(String method, OffsetDateTime approvedAt, String rawResponse) {
		this.status = PaymentStatus.DONE;
		this.method = method;
		this.approvedAt = approvedAt;
		this.rawResponse = rawResponse;
	}

	void markFailed(String failureCode, String failureMessage, String rawResponse) {
		this.status = PaymentStatus.FAILED;
		this.failureCode = failureCode;
		this.failureMessage = failureMessage != null && failureMessage.length() > MAX_FAILURE_MESSAGE_LENGTH
				? failureMessage.substring(0, MAX_FAILURE_MESSAGE_LENGTH)
				: failureMessage;
		this.rawResponse = rawResponse;
	}

	public Long getOrderId() {
		return orderId;
	}

	public PaymentStatus getStatus() {
		return status;
	}

	public String getPaymentKey() {
		return paymentKey;
	}

	public String getMethod() {
		return method;
	}

	public OffsetDateTime getRequestedAt() {
		return requestedAt;
	}

	public OffsetDateTime getApprovedAt() {
		return approvedAt;
	}

	public String getFailureMessage() {
		return failureMessage;
	}
}
