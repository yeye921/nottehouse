package team.delete.notteroom.order.returns;

import java.time.OffsetDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 반품·교환 신청. 상태는 이 객체에서 바꾸지 않고 ReturnRequestRepository 의 조건부 변경으로만 바꿉니다. */
@Entity
@Table(name = "return_request")
public class ReturnRequest {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private Long orderId;
	@Enumerated(EnumType.STRING)
	private ReturnType type;
	@Enumerated(EnumType.STRING)
	private ReturnReason reason;
	private String detail;
	@Enumerated(EnumType.STRING)
	private ReturnStatus status;
	private String rejectReason;
	private Integer refundAmount;
	private OffsetDateTime requestedAt;
	private OffsetDateTime collectingAt;
	private OffsetDateTime completedAt;
	private OffsetDateTime rejectedAt;
	private OffsetDateTime updatedAt;

	protected ReturnRequest() {
	}

	ReturnRequest(Long orderId, ReturnType type, ReturnReason reason, String detail, OffsetDateTime now) {
		this.orderId = orderId;
		this.type = type;
		this.reason = reason;
		this.detail = detail;
		this.status = ReturnStatus.REQUESTED;
		this.requestedAt = now;
		this.updatedAt = now;
	}

	public Long getId() {
		return id;
	}

	public Long getOrderId() {
		return orderId;
	}

	public ReturnType getType() {
		return type;
	}

	public ReturnReason getReason() {
		return reason;
	}

	public String getDetail() {
		return detail;
	}

	public ReturnStatus getStatus() {
		return status;
	}

	public String getRejectReason() {
		return rejectReason;
	}

	public Integer getRefundAmount() {
		return refundAmount;
	}

	public OffsetDateTime getRequestedAt() {
		return requestedAt;
	}

	public OffsetDateTime getCollectingAt() {
		return collectingAt;
	}

	public OffsetDateTime getCompletedAt() {
		return completedAt;
	}

	public OffsetDateTime getRejectedAt() {
		return rejectedAt;
	}
}
