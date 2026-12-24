package com.nottehouse.order;

import java.time.OffsetDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import com.nottehouse.coupon.CouponService;
import com.nottehouse.coupon.CouponType;

/**
 * 주문. 상태는 이 객체에서 바꾸지 않고 OrderRepository.changeStatus 로만 바꿉니다.
 * "지금 이 상태일 때만 바꾼다"는 조건을 DB에서 한 번에 확인해야 중복 승인을 막을 수 있기 때문입니다. (PAY-03)
 */
@Entity
@Table(name = "orders")
public class Order {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String orderNumber;
	private String idempotencyKey;
	/** 주문한 회원. 비회원 주문이면 null */
	private Long memberId;

	private String ordererName;
	private String ordererPhone;
	private String ordererEmail;
	private String recipientName;
	private String recipientPhone;
	private String postalCode;
	private String address1;
	private String address2;
	private String memo;

	private String orderName;
	private boolean madeToOrder;
	private int itemsAmount;
	private int couponDiscount;
	private int shippingFee;
	private int totalAmount;

	/** 쓴 쿠폰. 회원이 탈퇴하면 쿠폰이 지워져 null 이 되고, 이름과 종류는 기록으로 남습니다. */
	private Long memberCouponId;
	private String couponName;
	@Enumerated(EnumType.STRING)
	private CouponType couponType;

	@Enumerated(EnumType.STRING)
	private OrderStatus status;

	private String courier;
	private String trackingNumber;
	private OffsetDateTime shippedAt;

	@Enumerated(EnumType.STRING)
	private CancelReason cancelReason;
	private String cancelReasonDetail;
	private OffsetDateTime cancelRequestedAt;
	@Enumerated(EnumType.STRING)
	private OrderStatus cancelRequestedFrom;
	private OffsetDateTime canceledAt;

	private OffsetDateTime createdAt;
	private OffsetDateTime updatedAt;

	protected Order() {
	}

	/** "결제 대기" 주문을 만듭니다. 금액은 서버가 DB 가격으로 계산한 값만 받습니다. */
	public Order(String orderNumber, String idempotencyKey, Long memberId, Orderer orderer, Shipping shipping,
			String orderName, boolean madeToOrder, int itemsAmount, int shippingFee, CouponService.Applied coupon) {
		OffsetDateTime now = OffsetDateTime.now();
		this.orderNumber = orderNumber;
		this.idempotencyKey = idempotencyKey;
		this.memberId = memberId;
		this.ordererName = orderer.name();
		this.ordererPhone = orderer.phone();
		this.ordererEmail = orderer.email();
		this.recipientName = shipping.recipientName();
		this.recipientPhone = shipping.recipientPhone();
		this.postalCode = shipping.postalCode();
		this.address1 = shipping.address1();
		this.address2 = shipping.address2();
		this.memo = shipping.memo();
		this.orderName = orderName;
		this.madeToOrder = madeToOrder;
		this.itemsAmount = itemsAmount;
		if (coupon != null) {
			this.memberCouponId = coupon.memberCouponId();
			this.couponName = coupon.name();
			this.couponType = coupon.type();
			this.couponDiscount = coupon.discount();
		}
		this.shippingFee = shippingFee;
		// 결제 금액 = 상품 금액 − 쿠폰 할인 + 배송비 (O-07)
		this.totalAmount = itemsAmount - couponDiscount + shippingFee;
		this.status = OrderStatus.PENDING;
		this.createdAt = now;
		this.updatedAt = now;
	}

	public record Orderer(String name, String phone, String email) {
	}

	public record Shipping(String recipientName, String recipientPhone, String postalCode, String address1,
			String address2, String memo) {
	}

	public Long getId() {
		return id;
	}

	public Long getMemberId() {
		return memberId;
	}

	public String getOrderNumber() {
		return orderNumber;
	}

	public String getOrderName() {
		return orderName;
	}

	public boolean isMadeToOrder() {
		return madeToOrder;
	}

	public int getItemsAmount() {
		return itemsAmount;
	}

	public int getCouponDiscount() {
		return couponDiscount;
	}

	public Long getMemberCouponId() {
		return memberCouponId;
	}

	public String getCouponName() {
		return couponName;
	}

	public CouponType getCouponType() {
		return couponType;
	}

	public int getShippingFee() {
		return shippingFee;
	}

	public int getTotalAmount() {
		return totalAmount;
	}

	public OrderStatus getStatus() {
		return status;
	}

	public Orderer getOrderer() {
		return new Orderer(ordererName, ordererPhone, ordererEmail);
	}

	public Shipping getShipping() {
		return new Shipping(recipientName, recipientPhone, postalCode, address1, address2, memo);
	}

	public String getCourier() {
		return courier;
	}

	public String getTrackingNumber() {
		return trackingNumber;
	}

	public OffsetDateTime getShippedAt() {
		return shippedAt;
	}

	public CancelReason getCancelReason() {
		return cancelReason;
	}

	public String getCancelReasonDetail() {
		return cancelReasonDetail;
	}

	public OffsetDateTime getCancelRequestedAt() {
		return cancelRequestedAt;
	}

	public OrderStatus getCancelRequestedFrom() {
		return cancelRequestedFrom;
	}

	public OffsetDateTime getCanceledAt() {
		return canceledAt;
	}

	public OffsetDateTime getCreatedAt() {
		return createdAt;
	}
}
