package team.delete.notteroom.order.lookup;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import team.delete.notteroom.member.CurrentMember;
import team.delete.notteroom.order.returns.ReturnService;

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

	public record ReturnRequest(String phone, String type, String reason, String detail,
			List<ReturnService.ItemRequest> items, List<String> photoKeys) {
	}

	public record ReturnPhotoResponse(String photoKey) {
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

	@PostMapping(path = "/{orderNumber}/return-photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<ReturnPhotoResponse> uploadReturnPhoto(@PathVariable String orderNumber,
			@RequestParam(value = "file", required = false) MultipartFile file,
			@RequestParam(value = "phone", required = false) String phone) {
		String key = service.uploadReturnPhoto(orderNumber, phone, CurrentMember.id().orElse(null), file);
		return ResponseEntity.status(HttpStatus.CREATED).body(new ReturnPhotoResponse(key));
	}

	@PostMapping("/{orderNumber}/return-request")
	public OrderLookupResponse requestReturn(@PathVariable String orderNumber, @RequestBody ReturnRequest request) {
		ReturnService.Command command = request == null ? null
				: new ReturnService.Command(request.type(), request.reason(), request.detail(), request.items(),
						request.photoKeys());
		return service.requestReturn(orderNumber, request == null ? null : request.phone(),
				CurrentMember.id().orElse(null), command);
	}
}
