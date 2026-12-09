package team.delete.notteroom.product;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import team.delete.notteroom.common.error.ApiException;

@Service
@Transactional(readOnly = true)
public class ProductService {

	private final ProductRepository products;
	private final ProductOptionRepository options;
	private final ProductImageRepository images;
	private final ProductInfoNoticeRepository infoNotices;

	public ProductService(ProductRepository products, ProductOptionRepository options,
			ProductImageRepository images, ProductInfoNoticeRepository infoNotices) {
		this.products = products;
		this.options = options;
		this.images = images;
		this.infoNotices = infoNotices;
	}

	/** 판매 중·품절 상품을 노출 순서대로 (P-01, P-04) */
	public ProductListResponse list() {
		List<Product> visible = products.findByStatusNotAndDeletedFalseOrderByDisplayOrderAscIdAsc(ProductStatus.HIDDEN);
		Map<Long, String> thumbnails = thumbnailsOf(visible.stream().map(Product::getId).toList());
		return new ProductListResponse(visible.stream()
				.map(product -> new ProductListResponse.Item(product.getId(), product.getName(),
						product.getPrice(), thumbnails.getOrDefault(product.getId(), ""), product.getStatus(),
						product.isMadeToOrder()))
				.toList());
	}

	/** 상품 상세와 옵션, 상품 정보 고시 (P-02~P-05, P-09). 없거나 숨김이면 404 */
	public ProductDetailResponse detail(Long id) {
		Product product = products.findByIdAndStatusNotAndDeletedFalse(id, ProductStatus.HIDDEN)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다."));
		List<ProductImage> productImages = images.findByProductIdOrderByDisplayOrderAscIdAsc(id);
		return new ProductDetailResponse(product.getId(), product.getName(), product.getPrice(),
				product.getDescription(), product.getStatus(), product.isMadeToOrder(),
				pathsOf(productImages, ImageKind.MAIN), pathsOf(productImages, ImageKind.DETAIL),
				options.findByProductIdAndDeletedFalseOrderByDisplayOrderAscIdAsc(id).stream()
						.map(option -> new ProductDetailResponse.Option(option.getId(), option.getName(),
								option.getExtraPrice(), option.isSoldOut()))
						.toList(),
				infoNoticeOf(id));
	}

	/** 상품 정보 고시 (P-09). 화면 순서대로 */
	public List<InfoNoticeItem> infoNoticeOf(Long productId) {
		return infoNotices.findByProductIdOrderByDisplayOrderAscIdAsc(productId).stream()
				.map(notice -> new InfoNoticeItem(notice.getLabel(), notice.getContent()))
				.toList();
	}

	/** 상품별 썸네일(첫 번째 대표 사진) 경로. 사진이 없는 상품은 들어 있지 않습니다. */
	public Map<Long, String> thumbnailsOf(Collection<Long> productIds) {
		Map<Long, String> thumbnails = new LinkedHashMap<>();
		if (productIds.isEmpty()) {
			return thumbnails;
		}
		// 순서대로 오므로 상품마다 처음 만난 사진이 첫 번째 대표 사진입니다.
		for (ProductImage image : images.findByProductIdInAndKindOrderByDisplayOrderAscIdAsc(productIds,
				ImageKind.MAIN)) {
			thumbnails.putIfAbsent(image.getProductId(), image.getPath());
		}
		return thumbnails;
	}

	private static List<String> pathsOf(List<ProductImage> productImages, ImageKind kind) {
		return productImages.stream().filter(image -> image.getKind() == kind).map(ProductImage::getPath).toList();
	}
}
