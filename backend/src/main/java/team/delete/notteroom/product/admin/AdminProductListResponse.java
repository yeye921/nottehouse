package team.delete.notteroom.product.admin;

import java.util.List;

import team.delete.notteroom.product.ProductStatus;

/** docs/api.md "관리자 상품 목록"의 응답 */
public record AdminProductListResponse(List<Item> products) {

	public record Item(Long id, String name, int price, Integer listPrice, ProductStatus status, boolean madeToOrder, int displayOrder,
			String thumbnailUrl, int optionCount, List<Long> categoryIds) {
	}
}
