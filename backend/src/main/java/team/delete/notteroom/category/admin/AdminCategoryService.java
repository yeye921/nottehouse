package team.delete.notteroom.category.admin;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import team.delete.notteroom.category.Category;
import team.delete.notteroom.category.CategoryRepository;
import team.delete.notteroom.category.ProductCategoryRepository;
import team.delete.notteroom.common.error.ApiException;

/** 관리자 카테고리 관리 (A-15) */
@Service
public class AdminCategoryService {

	static final int MAX_NAME_LENGTH = 20;

	private final CategoryRepository categories;
	private final ProductCategoryRepository productCategories;

	public AdminCategoryService(CategoryRepository categories, ProductCategoryRepository productCategories) {
		this.categories = categories;
		this.productCategories = productCategories;
	}

	@Transactional(readOnly = true)
	public AdminCategoryListResponse list() {
		return toList(categories.findAllByOrderByDisplayOrderAscIdAsc());
	}

	@Transactional
	public AdminCategoryResponse create(AdminCategoryRequest request) {
		String name = validName(request);
		if (categories.existsByName(name)) {
			throw duplicate();
		}
		Category category = categories.save(new Category(name, categories.maxDisplayOrder() + 1));
		return new AdminCategoryResponse(category.getId(), category.getName(), 0);
	}

	@Transactional
	public AdminCategoryResponse rename(Long id, AdminCategoryRequest request) {
		Category category = find(id);
		String name = validName(request);
		if (categories.existsByNameAndIdNot(name, id)) {
			throw duplicate();
		}
		category.rename(name);
		return new AdminCategoryResponse(category.getId(), category.getName(),
				productCategories.productCounts().getOrDefault(id, 0));
	}

	/** 상품은 지우지 않고 이 카테고리에서만 뺍니다. */
	@Transactional
	public void delete(Long id) {
		Category category = find(id);
		productCategories.removeCategory(id);
		categories.delete(category);
	}

	@Transactional
	public AdminCategoryListResponse reorder(AdminCategoryRequest.Order request) {
		List<Category> all = categories.findAllByOrderByDisplayOrderAscIdAsc();
		List<Long> ids = request == null ? null : request.ids();
		Set<Long> existing = new HashSet<>(all.stream().map(Category::getId).toList());
		// 보는 사이 다른 곳에서 추가·삭제했을 수 있어, 지금 있는 카테고리를 빠짐없이 받아야만 바꿉니다.
		if (ids == null || ids.size() != existing.size() || !existing.equals(new HashSet<>(ids))) {
			throw invalid("카테고리 목록이 바뀌었습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.");
		}
		Map<Long, Category> byId = new HashMap<>();
		all.forEach(category -> byId.put(category.getId(), category));
		for (int i = 0; i < ids.size(); i++) {
			byId.get(ids.get(i)).moveTo(i + 1);
		}
		categories.flush();
		return list();
	}

	private AdminCategoryListResponse toList(List<Category> all) {
		Map<Long, Integer> counts = productCategories.productCounts();
		return new AdminCategoryListResponse(all.stream()
				.map(category -> new AdminCategoryResponse(category.getId(), category.getName(),
						counts.getOrDefault(category.getId(), 0)))
				.toList());
	}

	private Category find(Long id) {
		return categories.findById(id)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND", "카테고리를 찾을 수 없습니다."));
	}

	private static String validName(AdminCategoryRequest request) {
		String name = request == null || request.name() == null ? "" : request.name().strip();
		if (name.isEmpty() || name.length() > MAX_NAME_LENGTH) {
			throw invalid("카테고리 이름은 1~20자로 입력해 주세요.");
		}
		return name;
	}

	private static ApiException duplicate() {
		return invalid("같은 이름의 카테고리가 있습니다.");
	}

	private static ApiException invalid(String message) {
		return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
	}
}
