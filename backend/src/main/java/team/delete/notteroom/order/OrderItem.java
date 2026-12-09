package team.delete.notteroom.order;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 주문 상품. 이름과 단가는 주문 시점 값을 복사해 둡니다. */
@Entity
@Table(name = "order_item")
public class OrderItem {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private Long orderId;
	private Long productId;
	private Long optionId;
	private String productName;
	private String optionName;
	private int unitPrice;
	private int quantity;

	protected OrderItem() {
	}

	public OrderItem(Long orderId, Long productId, Long optionId, String productName, String optionName,
			int unitPrice, int quantity) {
		this.orderId = orderId;
		this.productId = productId;
		this.optionId = optionId;
		this.productName = productName;
		this.optionName = optionName;
		this.unitPrice = unitPrice;
		this.quantity = quantity;
	}

	public Long getId() {
		return id;
	}

	public Long getOrderId() {
		return orderId;
	}

	public Long getProductId() {
		return productId;
	}

	public Long getOptionId() {
		return optionId;
	}

	public String getProductName() {
		return productName;
	}

	public String getOptionName() {
		return optionName;
	}

	public int getUnitPrice() {
		return unitPrice;
	}

	public int getQuantity() {
		return quantity;
	}
}
