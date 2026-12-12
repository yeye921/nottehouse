package team.delete.notteroom.category;

import java.time.OffsetDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 상품 카테고리 (P-11, A-15) */
@Entity
@Table(name = "category")
public class Category {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String name;

	private int displayOrder;

	private OffsetDateTime createdAt;

	protected Category() {
	}

	public Category(String name, int displayOrder) {
		this.name = name;
		this.displayOrder = displayOrder;
		this.createdAt = OffsetDateTime.now();
	}

	public void rename(String name) {
		this.name = name;
	}

	public void moveTo(int displayOrder) {
		this.displayOrder = displayOrder;
	}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public int getDisplayOrder() {
		return displayOrder;
	}
}
