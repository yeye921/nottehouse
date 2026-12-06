package team.delete.notteroom.product;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "product_image")
public class ProductImage {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private Long productId;

	/** /images/... 로 시작하는 경로 */
	private String path;

	@Enumerated(EnumType.STRING)
	private ImageKind kind;

	private int displayOrder;

	protected ProductImage() {
	}

	public ProductImage(Long productId, String path, ImageKind kind, int displayOrder) {
		this.productId = productId;
		this.path = path;
		this.kind = kind;
		this.displayOrder = displayOrder;
	}

	public Long getProductId() {
		return productId;
	}

	public String getPath() {
		return path;
	}

	public ImageKind getKind() {
		return kind;
	}
}
