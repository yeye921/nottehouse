package team.delete.notteroom.product;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "product_option")
public class ProductOption {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private Long productId;

	private String name;

	/** 옵션 추가금. 원 단위 정수 */
	private int extraPrice;

	private boolean soldOut;

	private int displayOrder;

	/** 주문된 적 있어 실제로 지우지 않고 감춘 옵션 */
	private boolean deleted;

	protected ProductOption() {
	}

	public ProductOption(Long productId, String name, int extraPrice, boolean soldOut, int displayOrder) {
		this.productId = productId;
		update(name, extraPrice, soldOut, displayOrder);
	}

	public void update(String name, int extraPrice, boolean soldOut, int displayOrder) {
		this.name = name;
		this.extraPrice = extraPrice;
		this.soldOut = soldOut;
		this.displayOrder = displayOrder;
	}

	public void markDeleted() {
		this.deleted = true;
	}

	public boolean isDeleted() {
		return deleted;
	}

	public Long getId() {
		return id;
	}

	public Long getProductId() {
		return productId;
	}

	public String getName() {
		return name;
	}

	public int getExtraPrice() {
		return extraPrice;
	}

	public boolean isSoldOut() {
		return soldOut;
	}
}
