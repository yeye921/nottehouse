package team.delete.notteroom.product;

import java.util.List;

/** docs/api.md "상품 상세"의 응답 */
public record ProductDetailResponse(Long id, String name, int price, Integer listPrice, Integer discountRate,
		String description, ProductStatus status,
		boolean madeToOrder, List<String> mainImages, List<String> detailImages, List<Option> options, List<InfoNoticeItem> infoNotice) {

	public record Option(Long id, String name, int extraPrice, boolean soldOut) {
	}
}
