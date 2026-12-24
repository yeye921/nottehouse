package com.nottehouse.coupon;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.nottehouse.common.error.ApiException;
import com.nottehouse.member.CurrentMember;

/** 내 쿠폰 목록, 쿠폰 코드 등록 (CP-05, CP-08). 로그인한 회원 자신의 쿠폰만 다룹니다. */
@RestController
@RequestMapping("/api/coupons")
public class CouponController {

	private final CouponService service;

	public CouponController(CouponService service) {
		this.service = service;
	}

	public record RegisterRequest(String code) {
	}

	@GetMapping("/me")
	public MyCouponResponse.ListResponse myCoupons() {
		return service.myCoupons(memberId());
	}

	@PostMapping("/register")
	@ResponseStatus(HttpStatus.CREATED)
	public MyCouponResponse register(@RequestBody(required = false) RegisterRequest request) {
		long memberId = memberId();
		return service.register(memberId, request == null ? null : request.code());
	}

	private static long memberId() {
		return CurrentMember.id()
				.orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_REQUIRED", "로그인이 필요합니다."));
	}
}
