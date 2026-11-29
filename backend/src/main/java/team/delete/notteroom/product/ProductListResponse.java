package team.delete.notteroom.product;

import java.util.List;

/** docs/api.md "상품 목록"의 응답 */
public record ProductListResponse(List<Item> products) {

	public record Item(Long id, String name, int price, String thumbnailUrl, ProductStatus status,
			boolean madeToOrder) {
	}
}
