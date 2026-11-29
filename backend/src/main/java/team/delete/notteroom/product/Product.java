package team.delete.notteroom.product;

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

	protected Product() {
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
