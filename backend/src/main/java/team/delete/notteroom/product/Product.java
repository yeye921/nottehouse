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

	/** 판매가. 원 단위 정수 */
	private int price;

	/** 할인 전 정가. 할인하지 않으면 null 이고, 있으면 판매가보다 큽니다. (P-10) */
	private Integer listPrice;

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

	public Product(String name, int price, Integer listPrice, String description, boolean madeToOrder,
			ProductStatus status, int displayOrder) {
		this.createdAt = OffsetDateTime.now();
		update(name, price, listPrice, description, madeToOrder, status, displayOrder);
	}

	public void update(String name, int price, Integer listPrice, String description, boolean madeToOrder,
			ProductStatus status, int displayOrder) {
		this.name = name;
		this.price = price;
		this.listPrice = listPrice;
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

	public Integer getListPrice() {
		return listPrice;
	}

	/** 할인율(%). 정가가 없으면 null (P-10) */
	public Integer getDiscountRate() {
		return discountRate(price, listPrice);
	}

	/** (정가 - 판매가) / 정가 의 소수점을 버린 값. 정가가 없으면 null */
	public static Integer discountRate(int price, Integer listPrice) {
		if (listPrice == null || listPrice <= 0) {
			return null;
		}
		return (int) ((listPrice - (long) price) * 100 / listPrice);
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
