package team.delete.notteroom.category.admin;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 관리자 카테고리 관리 (A-15) */
@RestController
@RequestMapping("/api/admin/categories")
public class AdminCategoryController {

	private final AdminCategoryService service;

	public AdminCategoryController(AdminCategoryService service) {
		this.service = service;
	}

	@GetMapping
	public AdminCategoryListResponse list() {
		return service.list();
	}

	@PostMapping
	public ResponseEntity<AdminCategoryResponse> create(@RequestBody AdminCategoryRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
	}

	@PutMapping("/order")
	public AdminCategoryListResponse reorder(@RequestBody AdminCategoryRequest.Order request) {
		return service.reorder(request);
	}

	@PutMapping("/{id}")
	public AdminCategoryResponse rename(@PathVariable Long id, @RequestBody AdminCategoryRequest request) {
		return service.rename(id, request);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		service.delete(id);
		return ResponseEntity.noContent().build();
	}
}
