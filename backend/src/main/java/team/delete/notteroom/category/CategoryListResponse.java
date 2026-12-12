package team.delete.notteroom.category;

import java.util.List;

/** docs/api.md "카테고리 목록"의 응답 */
public record CategoryListResponse(List<Item> categories) {

	public record Item(Long id, String name) {
	}
}
