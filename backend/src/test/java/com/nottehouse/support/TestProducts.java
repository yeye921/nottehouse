package com.nottehouse.support;

import org.springframework.jdbc.core.JdbcTemplate;

/** 테스트가 쓰는 상품 데이터를 test 스키마에 직접 넣고 지웁니다. */
public final class TestProducts {

	private TestProducts() {
	}

	public static void clear(JdbcTemplate jdbc) {
		// 주문이 상품을 가리키므로 주문부터 지웁니다.
		jdbc.update("delete from return_photo");
		jdbc.update("delete from return_request_item");
		jdbc.update("delete from return_request");
		// 받은 쿠폰이 쓴 주문을 가리키므로 주문보다 먼저 지웁니다.
		jdbc.update("delete from member_coupon");
		jdbc.update("delete from coupon");
		jdbc.update("delete from payment");
		jdbc.update("delete from order_item");
		jdbc.update("delete from orders");
		jdbc.update("delete from product_category");
		jdbc.update("delete from category");
		jdbc.update("delete from product_image");
		jdbc.update("delete from product_info_notice");
		jdbc.update("delete from product_option");
		jdbc.update("delete from product");
	}

	public static void product(JdbcTemplate jdbc, long id, String name, int price, String status,
			boolean madeToOrder, int displayOrder) {
		jdbc.update("""
				insert into product (id, name, price, description, made_to_order, status, display_order)
				values (?, ?, ?, ?, ?, ?, ?)
				""", id, name, price, name + " 설명", madeToOrder, status, displayOrder);
	}

	/** 할인 상품으로 만듭니다. (P-10) */
	public static void listPrice(JdbcTemplate jdbc, long productId, Integer listPrice) {
		jdbc.update("update product set list_price = ? where id = ?", listPrice, productId);
	}

	public static void option(JdbcTemplate jdbc, long id, long productId, String name, int extraPrice,
			boolean soldOut, int displayOrder) {
		jdbc.update("""
				insert into product_option (id, product_id, name, extra_price, sold_out, display_order)
				values (?, ?, ?, ?, ?, ?)
				""", id, productId, name, extraPrice, soldOut, displayOrder);
	}

	public static void image(JdbcTemplate jdbc, long productId, String path, String kind, int displayOrder) {
		jdbc.update("insert into product_image (product_id, path, kind, display_order) values (?, ?, ?, ?)",
				productId, path, kind, displayOrder);
	}

	/** 카테고리를 만듭니다. (P-11) */
	public static void category(JdbcTemplate jdbc, long id, String name, int displayOrder) {
		jdbc.update("insert into category (id, name, display_order) values (?, ?, ?)", id, name, displayOrder);
	}

	public static void addToCategory(JdbcTemplate jdbc, long productId, long categoryId) {
		jdbc.update("insert into product_category (product_id, category_id) values (?, ?)", productId, categoryId);
	}
}
