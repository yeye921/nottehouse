package team.delete.notteroom.category.admin;

/** docs/api.md "관리자 카테고리 관리"의 카테고리 한 개 */
public record AdminCategoryResponse(Long id, String name, int productCount) {
}
