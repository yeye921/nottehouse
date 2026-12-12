package team.delete.notteroom.product;

import java.util.List;

/** docs/api.md "상품 목록"의 응답. 찜 목록도 같은 모양입니다. */
public record ProductListResponse(List<Item> products) {

	public record Item(Long id, String name, int price, Integer listPrice, Integer discountRate, String thumbnailUrl,
			ProductStatus status, boolean madeToOrder, List<Long> categoryIds) {

		public static Item of(Product product, String thumbnailUrl, List<Long> categoryIds) {
			return new Item(product.getId(), product.getName(), product.getPrice(), product.getListPrice(),
					product.getDiscountRate(), thumbnailUrl, product.getStatus(), product.isMadeToOrder(), categoryIds);
		}
	}
}
