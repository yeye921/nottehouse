package team.delete.notteroom.order.lookup;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import team.delete.notteroom.common.error.ApiException;
import team.delete.notteroom.member.CurrentMember;

/** 로그인한 회원의 내 주문 (M-12, O-11) */
@RestController
@RequestMapping("/api/orders")
public class MemberOrderController {

	private final OrderLookupService service;

	public MemberOrderController(OrderLookupService service) {
		this.service = service;
	}

	@GetMapping
	public MemberOrderListResponse list() {
		return service.memberOrders(memberId());
	}

	@GetMapping("/{orderNumber}")
	public OrderLookupResponse detail(@PathVariable String orderNumber) {
		return service.memberOrder(memberId(), orderNumber);
	}

	private static long memberId() {
		return CurrentMember.id()
				.orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_REQUIRED", "로그인이 필요합니다."));
	}
}
