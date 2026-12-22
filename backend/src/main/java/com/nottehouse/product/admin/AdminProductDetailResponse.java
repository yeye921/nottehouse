package com.nottehouse.product.admin;

import java.util.List;

import com.nottehouse.product.InfoNoticeItem;
import com.nottehouse.product.ProductStatus;

/** docs/api.md "관리자 상품 상세"의 응답 */
public record AdminProductDetailResponse(Long id, String name, int price, Integer listPrice, String description, ProductStatus status,
		boolean madeToOrder, int displayOrder, List<Long> categoryIds, List<String> mainImages, List<String> detailImages,
		List<Option> options, List<InfoNoticeItem> infoNotice) {

	public record Option(Long id, String name, int extraPrice, boolean soldOut) {
	}
}
