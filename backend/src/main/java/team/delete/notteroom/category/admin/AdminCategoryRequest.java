package team.delete.notteroom.category.admin;

import java.util.List;

/** 카테고리 추가·이름 변경 요청 */
public record AdminCategoryRequest(String name) {

	/** 순서 변경 요청 */
	public record Order(List<Long> ids) {
	}
}
