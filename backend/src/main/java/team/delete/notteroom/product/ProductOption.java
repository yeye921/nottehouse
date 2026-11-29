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

	protected ProductOption() {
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
