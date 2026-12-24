package com.nottehouse.coupon;

import java.time.LocalDate;
import java.util.Locale;
import java.util.regex.Pattern;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.nottehouse.common.error.ApiException;

/** 관리자 쿠폰 관리 (A-10, CP-02, CP-04, CP-10). 쿠폰은 만든 뒤 중지·중지 풀기만 됩니다. */
@RestController
@RequestMapping("/api/admin/coupons")
public class AdminCouponController {

	static final int MAX_NAME_LENGTH = 50;
	static final int MAX_DISCOUNT = 1_000_000;
	static final int MAX_MIN_ORDER = 10_000_000;
	static final int MAX_VALID_DAYS = 365;
	private static final Pattern CODE = Pattern.compile("[A-Z0-9]{4,20}");

	private final CouponRepository coupons;

	public AdminCouponController(CouponRepository coupons) {
		this.coupons = coupons;
	}

	public record CreateRequest(String name, CouponType type, String code, Integer discountAmount,
			Integer minOrderAmount, LocalDate startDate, LocalDate endDate, Integer validDays,
			Boolean signupAutoIssue) {
	}

	public record StopRequest(Boolean stopped) {
	}

	@GetMapping
	@Transactional(readOnly = true)
	public AdminCouponResponse.ListResponse list() {
		return new AdminCouponResponse.ListResponse(
				coupons.findAllCounted().stream().map(AdminCouponResponse::of).toList());
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	@Transactional
	public AdminCouponResponse create(@RequestBody(required = false) CreateRequest request) {
		CouponRepository.NewCoupon coupon = validate(request);
		if (coupon.code() != null && coupons.existsByCode(coupon.code())) {
			throw codeTaken();
		}
		long id;
		try {
			id = coupons.insert(coupon);
		} catch (DuplicateKeyException e) {
			// 같은 코드를 동시에 만든 경우
			throw codeTaken();
		}
		return AdminCouponResponse.of(coupons.findCounted(id).orElseThrow());
	}

	@PatchMapping("/{id}")
	@Transactional
	public AdminCouponResponse setStopped(@PathVariable long id, @RequestBody(required = false) StopRequest request) {
		if (request == null || request.stopped() == null) {
			throw invalid("stopped 값을 보내 주세요.");
		}
		if (coupons.setStopped(id, request.stopped()) == 0) {
			throw new ApiException(HttpStatus.NOT_FOUND, "COUPON_NOT_FOUND", "없는 쿠폰입니다.");
		}
		return AdminCouponResponse.of(coupons.findCounted(id).orElseThrow());
	}

	private static CouponRepository.NewCoupon validate(CreateRequest r) {
		if (r == null) {
			throw invalid("요청 내용이 없습니다.");
		}
		String name = r.name() == null ? "" : r.name().strip();
		if (name.isEmpty() || name.length() > MAX_NAME_LENGTH) {
			throw invalid("쿠폰 이름은 1~50자로 입력해 주세요.");
		}
		if (r.type() == null) {
			throw invalid("쿠폰 종류를 골라 주세요.");
		}
		String code = r.code() == null || r.code().isBlank() ? null : r.code().strip().toUpperCase(Locale.ROOT);
		if (code != null && !CODE.matcher(code).matches()) {
			throw invalid("쿠폰 코드는 영문·숫자 4~20자로 입력해 주세요.");
		}
		if (r.minOrderAmount() == null || r.minOrderAmount() < 0 || r.minOrderAmount() > MAX_MIN_ORDER) {
			throw invalid("최소 주문 금액은 0원~10,000,000원으로 입력해 주세요.");
		}
		if (r.type() == CouponType.AMOUNT) {
			if (r.discountAmount() == null || r.discountAmount() < 1 || r.discountAmount() > MAX_DISCOUNT) {
				throw invalid("할인 금액은 1원~1,000,000원으로 입력해 주세요.");
			}
			if (r.minOrderAmount() <= r.discountAmount()) {
				throw invalid("최소 주문 금액은 할인 금액보다 커야 합니다.");
			}
		} else if (r.discountAmount() != null) {
			throw invalid("무료배송 쿠폰에는 할인 금액을 넣지 않습니다.");
		}
		if (r.startDate() == null || r.endDate() == null || r.startDate().isAfter(r.endDate())) {
			throw invalid("쿠폰 기간을 확인해 주세요. 시작일은 종료일보다 늦을 수 없습니다.");
		}
		if (r.validDays() != null && (r.validDays() < 1 || r.validDays() > MAX_VALID_DAYS)) {
			throw invalid("사용 기간은 1~365일로 입력해 주세요.");
		}
		if (r.signupAutoIssue() == null) {
			throw invalid("가입 자동 지급 여부를 골라 주세요.");
		}
		if (code == null && !r.signupAutoIssue()) {
			throw invalid("코드가 없는 쿠폰은 가입 자동 지급으로만 줄 수 있습니다.");
		}
		return new CouponRepository.NewCoupon(name, r.type(), code, r.discountAmount(), r.minOrderAmount(),
				r.startDate(), r.endDate(), r.validDays(), r.signupAutoIssue());
	}

	private static ApiException codeTaken() {
		return new ApiException(HttpStatus.CONFLICT, "COUPON_CODE_TAKEN", "이미 쓰는 쿠폰 코드입니다.");
	}

	private static ApiException invalid(String message) {
		return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
	}
}
