package team.delete.notteroom.category;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 카테고리 목록 (P-01, P-11) */
@RestController
@RequestMapping("/api/categories")
public class CategoryController {

	private final CategoryRepository categories;

	public CategoryController(CategoryRepository categories) {
		this.categories = categories;
	}

	@GetMapping
	@Transactional(readOnly = true)
	public CategoryListResponse list() {
		return new CategoryListResponse(categories.findAllByOrderByDisplayOrderAscIdAsc().stream()
				.map(category -> new CategoryListResponse.Item(category.getId(), category.getName()))
				.toList());
	}
}
