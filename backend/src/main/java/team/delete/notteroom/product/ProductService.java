package team.delete.notteroom.product;

import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import team.delete.notteroom.category.ProductCategoryRepository;
import team.delete.notteroom.common.error.ApiException;

@Service
@Transactional(readOnly = true)
public class ProductService {

	private final ProductRepository products;
	private final ProductOptionRepository options;
	private final ProductImageRepository images;
	private final ProductInfoNoticeRepository infoNotices;
	private final ProductCategoryRepository productCategories;

	static final int MAX_KEYWORD_LENGTH = 50;

	public ProductService(ProductRepository products, ProductOptionRepository options,
			ProductImageRepository images, ProductInfoNoticeRepository infoNotices,
			ProductCategoryRepository productCategories) {
		this.products = products;
		this.options = options;
		this.images = images;
		this.infoNotices = infoNotices;
		this.productCategories = productCategories;
	}

	/**
	 * 판매 중·품절 상품을 노출 순서대로 (P-01, P-04). 카테고리(P-11)와 상품명 검색어(P-12)로 걸러 낼 수 있습니다.
	 * 상품 수가 많지 않아 걸러 내기는 불러온 뒤에 합니다.
	 */
	public ProductListResponse list(Long categoryId, String keyword) {
		String needle = keyword == null ? "" : keyword.strip().toLowerCase(Locale.ROOT);
		if (needle.length() > MAX_KEYWORD_LENGTH) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "검색어는 50자까지 입력할 수 있습니다.");
		}
		List<Product> visible = products.findByStatusNotAndDeletedFalseOrderByDisplayOrderAscIdAsc(ProductStatus.HIDDEN);
		if (categoryId != null) {
			Set<Long> inCategory = new HashSet<>(productCategories.productIdsOf(categoryId));
			visible = visible.stream().filter(product -> inCategory.contains(product.getId())).toList();
		}
		if (!needle.isEmpty()) {
			visible = visible.stream()
					.filter(product -> product.getName().toLowerCase(Locale.ROOT).contains(needle))
					.toList();
		}
		return toListResponse(visible);
	}

	/** 상품 목록 응답. 찜 목록도 같은 모양입니다. 받은 순서를 그대로 지킵니다. */
	public ProductListResponse toListResponse(List<Product> list) {
		List<Long> ids = list.stream().map(Product::getId).toList();
		Map<Long, String> thumbnails = thumbnailsOf(ids);
		Map<Long, List<Long>> categoryIds = productCategories.categoryIdsOf(ids);
		return new ProductListResponse(list.stream()
				.map(product -> ProductListResponse.Item.of(product, thumbnails.getOrDefault(product.getId(), ""),
						categoryIds.getOrDefault(product.getId(), List.of())))
				.toList());
	}

	/** 상품 상세와 옵션, 상품 정보 고시 (P-02~P-05, P-09). 없거나 숨김이면 404 */
	public ProductDetailResponse detail(Long id) {
		Product product = products.findByIdAndStatusNotAndDeletedFalse(id, ProductStatus.HIDDEN)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다."));
		List<ProductImage> productImages = images.findByProductIdOrderByDisplayOrderAscIdAsc(id);
		return new ProductDetailResponse(product.getId(), product.getName(), product.getPrice(),
				product.getListPrice(), product.getDiscountRate(), product.getDescription(), product.getStatus(), product.isMadeToOrder(),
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
