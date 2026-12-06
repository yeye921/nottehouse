package team.delete.notteroom.product;

import java.time.OffsetDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "product")
public class Product {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String name;

	/** 원 단위 정수 */
	private int price;

	private String description;

	private boolean madeToOrder;

	@Enumerated(EnumType.STRING)
	private ProductStatus status;

	private int displayOrder;

	/** 삭제 표시. 지난 주문을 지키려고 행은 남깁니다. (A-13) */
	private boolean deleted;

	private OffsetDateTime createdAt;
	private OffsetDateTime updatedAt;

	protected Product() {
	}

	public Product(String name, int price, String description, boolean madeToOrder, ProductStatus status,
			int displayOrder) {
		this.createdAt = OffsetDateTime.now();
		update(name, price, description, madeToOrder, status, displayOrder);
	}

	public void update(String name, int price, String description, boolean madeToOrder, ProductStatus status,
			int displayOrder) {
		this.name = name;
		this.price = price;
		this.description = description;
		this.madeToOrder = madeToOrder;
		this.status = status;
		this.displayOrder = displayOrder;
		this.updatedAt = OffsetDateTime.now();
	}

	public void markDeleted() {
		this.deleted = true;
		this.updatedAt = OffsetDateTime.now();
	}

	public boolean isDeleted() {
		return deleted;
	}

	public int getDisplayOrder() {
		return displayOrder;
	}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public int getPrice() {
		return price;
	}

	public String getDescription() {
		return description;
	}

	public boolean isMadeToOrder() {
		return madeToOrder;
	}

	public ProductStatus getStatus() {
		return status;
	}
}
