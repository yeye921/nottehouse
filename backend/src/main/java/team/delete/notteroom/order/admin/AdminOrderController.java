package team.delete.notteroom.order.admin;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

	private final AdminOrderService service;

	public AdminOrderController(AdminOrderService service) {
		this.service = service;
	}

	@GetMapping
	public AdminOrderListResponse list(@RequestParam(required = false) String status,
			@RequestParam(required = false) String q, @RequestParam(required = false) Integer page,
			@RequestParam(required = false) String returns) {
		return service.list(status, q, page, returns);
	}

	public record CompleteReturnRequest(Integer refundAmount) {
	}

	public record RejectReturnRequest(String reason) {
	}

	@PostMapping("/{orderNumber}/returns/{returnId}/collect")
	public AdminOrderDetailResponse collectReturn(@PathVariable String orderNumber, @PathVariable long returnId) {
		return service.collectReturn(orderNumber, returnId);
	}

	@PostMapping("/{orderNumber}/returns/{returnId}/complete")
	public AdminOrderDetailResponse completeReturn(@PathVariable String orderNumber, @PathVariable long returnId,
			@RequestBody(required = false) CompleteReturnRequest request) {
		return service.completeReturn(orderNumber, returnId, request == null ? null : request.refundAmount());
	}

	@PostMapping("/{orderNumber}/returns/{returnId}/reject")
	public AdminOrderDetailResponse rejectReturn(@PathVariable String orderNumber, @PathVariable long returnId,
			@RequestBody(required = false) RejectReturnRequest request) {
		return service.rejectReturn(orderNumber, returnId, request == null ? null : request.reason());
	}

	@GetMapping("/{orderNumber}")
	public AdminOrderDetailResponse detail(@PathVariable String orderNumber) {
		return service.detail(orderNumber);
	}

	@PostMapping("/{orderNumber}/cancel-approve")
	public AdminOrderDetailResponse approveCancel(@PathVariable String orderNumber) {
		return service.approveCancel(orderNumber);
	}

	@PostMapping("/{orderNumber}/cancel-reject")
	public AdminOrderDetailResponse rejectCancel(@PathVariable String orderNumber) {
		return service.rejectCancel(orderNumber);
	}

	@PatchMapping("/{orderNumber}")
	public AdminOrderDetailResponse update(@PathVariable String orderNumber,
			@RequestBody AdminOrderUpdateRequest request) {
		return service.update(orderNumber, request);
	}
}
