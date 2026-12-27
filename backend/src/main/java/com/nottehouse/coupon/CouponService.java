package com.nottehouse.coupon;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nottehouse.common.error.ApiException;

/**
 * 손님 쪽 쿠폰: 쿠폰함, 코드 등록, 가입 자동 지급, 주문에 쓸 수 있는지 판단 (docs/spec.md 6-6).
 * 날짜는 모두 한국 날짜로 판단합니다.
 */
@Service
public class CouponService {

	private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

	/** 주문에 쓰기로 한 쿠폰. 주문에 복사해 둡니다. */
	public record Applied(long memberCouponId, String name, CouponType type, int discount) {
	}

	private final CouponRepository coupons;
	private final MemberCouponRepository memberCoupons;

	public CouponService(CouponRepository coupons, MemberCouponRepository memberCoupons) {
		this.coupons = coupons;
		this.memberCoupons = memberCoupons;
	}

	@Transactional(readOnly = true)
	public MyCouponResponse.ListResponse myCoupons(long memberId) {
		LocalDate today = today();
		return new MyCouponResponse.ListResponse(memberCoupons.findByMember(memberId).stream()
				.map(held -> MyCouponResponse.of(held, today)).toList());
	}

	/** 쿠폰 코드 등록 (CP-05) */
	@Transactional
	public MyCouponResponse register(long memberId, String code) {
		String normalized = code == null ? "" : code.strip().toUpperCase(Locale.ROOT);
		if (normalized.isEmpty()) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "쿠폰 코드를 입력해 주세요.");
		}
		CouponRepository.Coupon coupon = coupons.findByCode(normalized)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "COUPON_NOT_FOUND", "없는 쿠폰 코드입니다."));
		LocalDate today = today();
		if (!coupon.issuableOn(today)) {
			throw new ApiException(HttpStatus.CONFLICT, "COUPON_NOT_REGISTERABLE", "지금은 등록할 수 없는 쿠폰입니다.");
		}
		long id = memberCoupons.issue(memberId, coupon.id(), coupon.expiresOnIfIssued(today), OffsetDateTime.now())
				.orElseThrow(() -> new ApiException(HttpStatus.CONFLICT, "COUPON_ALREADY_REGISTERED",
						"이미 받은 쿠폰입니다."));
		return MyCouponResponse.of(memberCoupons.find(id).orElseThrow(), today);
	}

	/** 가입한 회원에게 가입 자동 지급 쿠폰을 넣습니다. 가입과 같은 트랜잭션에서 부릅니다. (CP-06) */
	public void issueSignupCoupons(long memberId) {
		LocalDate today = today();
		OffsetDateTime now = OffsetDateTime.now();
		for (CouponRepository.Coupon coupon : coupons.findSignupAutoIssue()) {
			if (coupon.issuableOn(today)) {
				memberCoupons.issue(memberId, coupon.id(), coupon.expiresOnIfIssued(today), now);
			}
		}
	}

	/**
	 * 주문에 쓸 쿠폰을 확인하고 할인 금액을 계산합니다. 사용 처리는 하지 않습니다. (O-06, CP-03, CP-07)
	 * 쓸 수 없으면 COUPON_NOT_USABLE 입니다.
	 */
	public Applied apply(long memberId, long memberCouponId, int itemsAmount, int shippingFee) {
		MemberCouponRepository.Held held = memberCoupons.find(memberCouponId)
				.filter(found -> found.memberId() == memberId)
				.orElseThrow(CouponService::notUsable);
		if (!usable(held, itemsAmount, shippingFee)) {
			throw notUsable();
		}
		CouponRepository.Coupon coupon = held.coupon();
		int discount = coupon.type() == CouponType.FREE_SHIPPING ? shippingFee : coupon.discountAmount();
		return new Applied(held.id(), coupon.name(), coupon.type(), discount);
	}

	/** 결제 승인 직전에 주문에 담긴 쿠폰을 아직 쓸 수 있는지 다시 확인합니다. (PAY-06) */
	@Transactional(readOnly = true)
	public boolean stillUsable(long memberCouponId, int itemsAmount, int shippingFee) {
		return memberCoupons.find(memberCouponId).filter(held -> usable(held, itemsAmount, shippingFee)).isPresent();
	}

	private boolean usable(MemberCouponRepository.Held held, int itemsAmount, int shippingFee) {
		CouponRepository.Coupon coupon = held.coupon();
		if (held.usedOrderId() != null || coupon.stopped() || held.expiresOn().isBefore(today())
				|| itemsAmount < coupon.minOrderAmount()) {
			return false;
		}
		// 배송비가 없는 주문에는 무료배송 쿠폰을 쓸 수 없습니다. (CP-07)
		return coupon.type() != CouponType.FREE_SHIPPING || shippingFee > 0;
	}

	static LocalDate today() {
		return LocalDate.now(ZONE);
	}

	private static ApiException notUsable() {
		return new ApiException(HttpStatus.CONFLICT, "COUPON_NOT_USABLE", "사용할 수 없는 쿠폰입니다.");
	}
}
