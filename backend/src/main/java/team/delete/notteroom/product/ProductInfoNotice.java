package team.delete.notteroom.product;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 상품 정보 고시의 한 줄 (P-09) */
@Entity
@Table(name = "product_info_notice")
public class ProductInfoNotice {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private Long productId;

	private String label;

	private String content;

	private int displayOrder;

	protected ProductInfoNotice() {
	}

	public ProductInfoNotice(Long productId, String label, String content, int displayOrder) {
		this.productId = productId;
		this.label = label;
		this.content = content;
		this.displayOrder = displayOrder;
	}

	public String getLabel() {
		return label;
	}

	public String getContent() {
		return content;
	}
}
