package team.delete.notteroom.order.returns;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 반품·교환 신청에 담은 주문 상품과 수량 */
@Entity
@Table(name = "return_request_item")
public class ReturnRequestItem {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private Long returnRequestId;
	private Long orderItemId;
	private int quantity;

	protected ReturnRequestItem() {
	}

	ReturnRequestItem(Long returnRequestId, Long orderItemId, int quantity) {
		this.returnRequestId = returnRequestId;
		this.orderItemId = orderItemId;
		this.quantity = quantity;
	}

	public Long getReturnRequestId() {
		return returnRequestId;
	}

	public Long getOrderItemId() {
		return orderItemId;
	}

	public int getQuantity() {
		return quantity;
	}
}
