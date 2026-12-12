package team.delete.notteroom.wishlist;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import team.delete.notteroom.common.error.ApiException;
import team.delete.notteroom.product.Product;
import team.delete.notteroom.product.ProductListResponse;
import team.delete.notteroom.product.ProductRepository;
import team.delete.notteroom.product.ProductService;
import team.delete.notteroom.product.ProductStatus;

/** 찜하기 (M-14, docs/api.md 찜 목록·찜하기·찜 해제) */
@Service
public class WishlistService {

	static final int MAX_ITEMS = 100;

	private final WishlistRepository wishlist;
	private final ProductRepository products;
	private final ProductService productService;

	public WishlistService(WishlistRepository wishlist, ProductRepository products, ProductService productService) {
		this.wishlist = wishlist;
		this.products = products;
		this.productService = productService;
	}

	/** 최근 찜한 순. 판매 중지·삭제된 상품은 빼고 품절은 남깁니다. */
	@Transactional(readOnly = true)
	public ProductListResponse list(long memberId) {
		List<Long> ids = wishlist.productIdsOf(memberId);
		Map<Long, Product> visible = products.findByIdInAndStatusNotAndDeletedFalse(ids, ProductStatus.HIDDEN)
				.stream().collect(Collectors.toMap(Product::getId, Function.identity()));
		Map<Long, String> thumbnails = productService.thumbnailsOf(visible.keySet());
		return new ProductListResponse(ids.stream().filter(visible::containsKey).map(visible::get)
				.map(product -> new ProductListResponse.Item(product.getId(), product.getName(), product.getPrice(),
						thumbnails.getOrDefault(product.getId(), ""), product.getStatus(), product.isMadeToOrder()))
				.toList());
	}

	@Transactional
	public void add(long memberId, long productId) {
		products.findByIdAndStatusNotAndDeletedFalse(productId, ProductStatus.HIDDEN)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다."));
		wishlist.lockMember(memberId);
		if (wishlist.exists(memberId, productId)) {
			return;
		}
		if (wishlist.count(memberId) >= MAX_ITEMS) {
			throw new ApiException(HttpStatus.CONFLICT, "WISHLIST_FULL",
					"찜은 %d개까지 할 수 있습니다.".formatted(MAX_ITEMS));
		}
		wishlist.add(memberId, productId);
	}

	@Transactional
	public void remove(long memberId, long productId) {
		wishlist.remove(memberId, productId);
	}
}
