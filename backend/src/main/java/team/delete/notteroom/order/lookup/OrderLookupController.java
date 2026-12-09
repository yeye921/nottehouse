package team.delete.notteroom.order.lookup;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import team.delete.notteroom.member.CurrentMember;

@RestController
@RequestMapping("/api/orders")
public class OrderLookupController {

	private final OrderLookupService service;

	public OrderLookupController(OrderLookupService service) {
		this.service = service;
	}

	public record LookupRequest(String orderNumber, String phone) {
	}

	public record CancelRequest(String phone, String reason, String reasonDetail) {
	}

	@PostMapping("/lookup")
	public OrderLookupResponse lookup(@RequestBody LookupRequest request) {
		return service.lookup(request == null ? null : request.orderNumber(), request == null ? null : request.phone());
	}

	@PostMapping("/{orderNumber}/cancel-request")
	public OrderLookupResponse requestCancel(@PathVariable String orderNumber, @RequestBody CancelRequest request) {
		return service.requestCancel(orderNumber, request == null ? null : request.phone(),
				request == null ? null : request.reason(), request == null ? null : request.reasonDetail(),
				CurrentMember.id().orElse(null));
	}
}
