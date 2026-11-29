package team.delete.notteroom.order;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

	private final OrderService orderService;

	public OrderController(OrderService orderService) {
		this.orderService = orderService;
	}

	/** 새로 만들었으면 201, 같은 키로 다시 불러 기존 주문을 돌려주면 200 */
	@PostMapping
	public ResponseEntity<CreateOrderResponse> create(@RequestBody CreateOrderRequest request) {
		OrderService.Created created = orderService.create(request);
		return ResponseEntity.status(created.isNew() ? HttpStatus.CREATED : HttpStatus.OK).body(created.response());
	}
}
