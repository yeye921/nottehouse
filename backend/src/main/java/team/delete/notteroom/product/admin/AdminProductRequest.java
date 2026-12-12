package team.delete.notteroom.product.admin;

import java.util.List;

import team.delete.notteroom.product.InfoNoticeItem;

/** docs/api.md "관리자 상품 등록·수정"의 요청. 값 검사는 AdminProductService 가 합니다. */
public record AdminProductRequest(String name, Integer price, Integer listPrice, String description, String status, Boolean madeToOrder,
		Integer displayOrder, List<Long> categoryIds, List<String> mainImages, List<String> detailImages, List<Option> options,
		List<InfoNoticeItem> infoNotice) {

	public record Option(Long id, String name, Integer extraPrice, Boolean soldOut) {
	}
}
