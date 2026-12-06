package team.delete.notteroom.product.admin;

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

@RestController
@RequestMapping("/api/admin/products")
public class AdminProductController {

	private final AdminProductService service;

	public AdminProductController(AdminProductService service) {
		this.service = service;
	}

	@GetMapping
	public AdminProductListResponse list() {
		return service.list();
	}

	@GetMapping("/{id}")
	public AdminProductDetailResponse detail(@PathVariable Long id) {
		return service.detail(id);
	}

	@PostMapping
	public ResponseEntity<AdminProductDetailResponse> create(@RequestBody AdminProductRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
	}

	@PutMapping("/{id}")
	public AdminProductDetailResponse update(@PathVariable Long id, @RequestBody AdminProductRequest request) {
		return service.update(id, request);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		service.delete(id);
		return ResponseEntity.noContent().build();
	}
}
