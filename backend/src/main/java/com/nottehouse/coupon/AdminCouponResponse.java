package com.nottehouse.coupon;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

/** docs/api.md "관리자 쿠폰 관리"의 한 항목 */
public record AdminCouponResponse(long id, String name, CouponType type, String code, Integer discountAmount,
		int minOrderAmount, LocalDate startDate, LocalDate endDate, Integer validDays, boolean signupAutoIssue,
		boolean stopped, int issuedCount, int usedCount, OffsetDateTime createdAt) {

	private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

	public record ListResponse(List<AdminCouponResponse> coupons) {
	}

	static AdminCouponResponse of(CouponRepository.Counted counted) {
		CouponRepository.Coupon c = counted.coupon();
		return new AdminCouponResponse(c.id(), c.name(), c.type(), c.code(), c.discountAmount(), c.minOrderAmount(),
				c.startDate(), c.endDate(), c.validDays(), c.signupAutoIssue(), c.stopped(), counted.issuedCount(),
				counted.usedCount(), c.createdAt().atZoneSameInstant(ZONE).toOffsetDateTime());
	}
}
