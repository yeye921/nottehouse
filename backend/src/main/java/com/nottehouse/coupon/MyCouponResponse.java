package com.nottehouse.coupon;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

/** docs/api.md "내 쿠폰 목록"의 한 항목 */
public record MyCouponResponse(long memberCouponId, String name, CouponType type, Integer discountAmount,
		int minOrderAmount, LocalDate expiresOn, Status status, OffsetDateTime issuedAt, OffsetDateTime usedAt) {

	private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

	public enum Status {
		AVAILABLE, USED, EXPIRED, STOPPED
	}

	public record ListResponse(List<MyCouponResponse> coupons) {
	}

	static MyCouponResponse of(MemberCouponRepository.Held held, LocalDate today) {
		CouponRepository.Coupon coupon = held.coupon();
		return new MyCouponResponse(held.id(), coupon.name(), coupon.type(), coupon.discountAmount(),
				coupon.minOrderAmount(), held.expiresOn(), status(held, today), seoul(held.issuedAt()),
				seoul(held.usedAt()));
	}

	/** 쓴 쿠폰은 기간이 지나도 사용 완료입니다. (CP-08) */
	private static Status status(MemberCouponRepository.Held held, LocalDate today) {
		if (held.usedOrderId() != null) {
			return Status.USED;
		}
		if (held.coupon().stopped()) {
			return Status.STOPPED;
		}
		return held.expiresOn().isBefore(today) ? Status.EXPIRED : Status.AVAILABLE;
	}

	private static OffsetDateTime seoul(OffsetDateTime time) {
		return time == null ? null : time.atZoneSameInstant(ZONE).toOffsetDateTime();
	}
}
