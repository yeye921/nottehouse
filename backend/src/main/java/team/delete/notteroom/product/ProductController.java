package team.delete.notteroom.product;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/products")
public class ProductController {

	private final ProductService productService;

	public ProductController(ProductService productService) {
		this.productService = productService;
	}

	@GetMapping
	public ProductListResponse list(@RequestParam(required = false) Long category,
			@RequestParam(required = false) String q) {
		return productService.list(category, q);
	}

	@GetMapping("/{id}")
	public ProductDetailResponse detail(@PathVariable Long id) {
		return productService.detail(id);
	}
}
