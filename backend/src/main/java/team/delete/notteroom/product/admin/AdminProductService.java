package team.delete.notteroom.product.admin;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import team.delete.notteroom.category.CategoryRepository;
import team.delete.notteroom.category.ProductCategoryRepository;
import team.delete.notteroom.common.error.ApiException;
import team.delete.notteroom.order.OrderItemRepository;
import team.delete.notteroom.product.ImageKind;
import team.delete.notteroom.product.InfoNoticeItem;
import team.delete.notteroom.product.Product;
import team.delete.notteroom.product.ProductImage;
import team.delete.notteroom.product.ProductImageRepository;
import team.delete.notteroom.product.ProductInfoNotice;
import team.delete.notteroom.product.ProductInfoNoticeRepository;
import team.delete.notteroom.product.ProductOption;
import team.delete.notteroom.product.ProductOptionRepository;
import team.delete.notteroom.product.ProductRepository;
import team.delete.notteroom.product.ProductService;
import team.delete.notteroom.product.ProductStatus;

/** 관리자 상품 관리 (A-02, A-03, A-04, A-13) */
@Service
public class AdminProductService {

	static final int MAX_PRICE = 10_000_000;
	static final int MAX_EXTRA_PRICE = 1_000_000;
	static final int MAX_DISPLAY_ORDER = 9_999;
	static final int MAX_MAIN_IMAGES = 10;
	static final int MAX_DETAIL_IMAGES = 20;
	static final int MAX_OPTIONS = 50;
	static final int MAX_INFO_NOTICES = 30;
	static final int MAX_CATEGORIES = 20;

	/** 사진 경로는 /images/ 아래의 경로만 받습니다. 다른 사이트 주소나 상위 폴더(..)를 가리키지 못하게 합니다. */
	private static final Pattern IMAGE_PATH = Pattern.compile("/images/[A-Za-z0-9._/-]{1,290}");

	private final ProductRepository products;
	private final ProductOptionRepository options;
	private final ProductImageRepository images;
	private final ProductInfoNoticeRepository infoNotices;
	private final OrderItemRepository orderItems;
	private final ProductService productService;
	private final CategoryRepository categories;
	private final ProductCategoryRepository productCategories;

	public AdminProductService(ProductRepository products, ProductOptionRepository options,
			ProductImageRepository images, ProductInfoNoticeRepository infoNotices, OrderItemRepository orderItems,
			ProductService productService, CategoryRepository categories, ProductCategoryRepository productCategories) {
		this.categories = categories;
		this.productCategories = productCategories;
		this.products = products;
		this.options = options;
		this.images = images;
		this.infoNotices = infoNotices;
		this.orderItems = orderItems;
		this.productService = productService;
	}

	@Transactional(readOnly = true)
	public AdminProductListResponse list() {
		List<Product> all = products.findByDeletedFalseOrderByDisplayOrderAscIdAsc();
		List<Long> ids = all.stream().map(Product::getId).toList();
		Map<Long, String> thumbnails = productService.thumbnailsOf(ids);
		Map<Long, List<Long>> categoryIds = productCategories.categoryIdsOf(ids);
		Map<Long, Long> optionCounts = ids.isEmpty() ? Map.of()
				: options.findByProductIdInAndDeletedFalse(ids).stream()
						.collect(Collectors.groupingBy(ProductOption::getProductId, Collectors.counting()));
		return new AdminProductListResponse(all.stream()
				.map(product -> new AdminProductListResponse.Item(product.getId(), product.getName(),
						product.getPrice(), product.getListPrice(), product.getStatus(), product.isMadeToOrder(),
						product.getDisplayOrder(),
						thumbnails.getOrDefault(product.getId(), ""),
						optionCounts.getOrDefault(product.getId(), 0L).intValue(),
						categoryIds.getOrDefault(product.getId(), List.of())))
				.toList());
	}

	@Transactional(readOnly = true)
	public AdminProductDetailResponse detail(Long id) {
		return toDetail(find(id));
	}

	@Transactional
	public AdminProductDetailResponse create(AdminProductRequest request) {
		Valid valid = validate(request);
		checkCategoriesExist(valid.categoryIds());
		Product product = products.save(new Product(valid.name(), valid.price(), valid.listPrice(), valid.description(),
				valid.madeToOrder(), valid.status(), valid.displayOrder()));
		saveImagesAndOptions(product, valid);
		return toDetail(product);
	}

	@Transactional
	public AdminProductDetailResponse update(Long id, AdminProductRequest request) {
		Product product = find(id);
		Valid valid = validate(request);
		checkCategoriesExist(valid.categoryIds());
		product.update(valid.name(), valid.price(), valid.listPrice(), valid.description(), valid.madeToOrder(), valid.status(),
				valid.displayOrder());
		saveImagesAndOptions(product, valid);
		return toDetail(product);
	}

	@Transactional
	public void delete(Long id) {
		find(id).markDeleted();
	}

	private void saveImagesAndOptions(Product product, Valid valid) {
		Long productId = product.getId();

		productCategories.replace(productId, valid.categoryIds());

		images.deleteByProductId(productId);
		List<ProductImage> rows = new ArrayList<>();
		for (int i = 0; i < valid.mainImages().size(); i++) {
			rows.add(new ProductImage(productId, valid.mainImages().get(i), ImageKind.MAIN, i + 1));
		}
		for (int i = 0; i < valid.detailImages().size(); i++) {
			rows.add(new ProductImage(productId, valid.detailImages().get(i), ImageKind.DETAIL, i + 1));
		}
		images.saveAll(rows);

		infoNotices.deleteByProductId(productId);
		List<ProductInfoNotice> notices = new ArrayList<>();
		for (int i = 0; i < valid.infoNotice().size(); i++) {
			InfoNoticeItem item = valid.infoNotice().get(i);
			notices.add(new ProductInfoNotice(productId, item.label(), item.value(), i + 1));
		}
		infoNotices.saveAll(notices);

		Map<Long, ProductOption> existing = options.findByProductIdAndDeletedFalseOrderByDisplayOrderAscIdAsc(productId)
				.stream().collect(Collectors.toMap(ProductOption::getId, Function.identity()));
		Set<Long> kept = new HashSet<>();
		for (AdminProductRequest.Option option : valid.options()) {
			if (option.id() == null) {
				continue;
			}
			// 다른 상품의 옵션이나 이미 지운 옵션 번호는 받지 않습니다.
			if (!existing.containsKey(option.id()) || !kept.add(option.id())) {
				throw invalid("옵션 정보를 다시 확인해 주세요. 화면을 새로고침한 뒤 다시 저장해 주세요.");
			}
		}

		// 요청에 없는 옵션은 지웁니다. 주문된 적 있으면 주문 기록을 지키려고 감추기만 합니다.
		for (ProductOption option : existing.values()) {
			if (kept.contains(option.getId())) {
				continue;
			}
			if (orderItems.existsByOptionId(option.getId())) {
				option.markDeleted();
			}
			else {
				options.delete(option);
			}
		}

		for (int i = 0; i < valid.options().size(); i++) {
			AdminProductRequest.Option option = valid.options().get(i);
			String name = option.name().strip();
			if (option.id() == null) {
				options.save(new ProductOption(productId, name, option.extraPrice(), option.soldOut(), i + 1));
			}
			else {
				existing.get(option.id()).update(name, option.extraPrice(), option.soldOut(), i + 1);
			}
		}
		options.flush();
	}

	private Product find(Long id) {
		return products.findByIdAndDeletedFalse(id)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND", "상품을 찾을 수 없습니다."));
	}

	private AdminProductDetailResponse toDetail(Product product) {
		List<ProductImage> productImages = images.findByProductIdOrderByDisplayOrderAscIdAsc(product.getId());
		return new AdminProductDetailResponse(product.getId(), product.getName(), product.getPrice(),
				product.getListPrice(), product.getDescription(), product.getStatus(), product.isMadeToOrder(), product.getDisplayOrder(),
				productCategories.categoryIdsOf(List.of(product.getId())).getOrDefault(product.getId(), List.of()),
				pathsOf(productImages, ImageKind.MAIN), pathsOf(productImages, ImageKind.DETAIL),
				options.findByProductIdAndDeletedFalseOrderByDisplayOrderAscIdAsc(product.getId()).stream()
						.map(option -> new AdminProductDetailResponse.Option(option.getId(), option.getName(),
								option.getExtraPrice(), option.isSoldOut()))
						.toList(),
				productService.infoNoticeOf(product.getId()));
	}

	private static List<String> pathsOf(List<ProductImage> productImages, ImageKind kind) {
		return productImages.stream().filter(image -> image.getKind() == kind).map(ProductImage::getPath).toList();
	}

	private record Valid(String name, int price, Integer listPrice, String description, ProductStatus status, boolean madeToOrder,
			int displayOrder, List<Long> categoryIds, List<String> mainImages, List<String> detailImages,
			List<AdminProductRequest.Option> options, List<InfoNoticeItem> infoNotice) {
	}

	private void checkCategoriesExist(List<Long> categoryIds) {
		if (!categoryIds.isEmpty() && categories.findAllById(categoryIds).size() != categoryIds.size()) {
			throw invalid("카테고리 정보가 바뀌었습니다. 화면을 새로고침한 뒤 다시 저장해 주세요.");
		}
	}

	/** 카테고리 (P-11). 빠뜨리면 빈 목록으로 봅니다. */
	private static List<Long> categoryIds(List<Long> ids) {
		if (ids == null) {
			return List.of();
		}
		if (ids.size() > MAX_CATEGORIES) {
			throw invalid("카테고리는 20개까지 고를 수 있습니다.");
		}
		if (ids.contains(null) || new HashSet<>(ids).size() != ids.size()) {
			throw invalid("카테고리 정보를 다시 확인해 주세요.");
		}
		return ids;
	}

	private static Valid validate(AdminProductRequest request) {
		if (request == null) {
			throw invalid("상품 정보를 입력해 주세요.");
		}
		String name = request.name() == null ? "" : request.name().strip();
		if (name.isEmpty() || name.length() > 100) {
			throw invalid("상품명은 1~100자로 입력해 주세요.");
		}
		if (request.price() == null || request.price() < 0 || request.price() > MAX_PRICE) {
			throw invalid("가격은 0원~10,000,000원으로 입력해 주세요.");
		}
		Integer listPrice = request.listPrice();
		if (listPrice != null) {
			Integer rate = Product.discountRate(request.price(), listPrice);
			if (listPrice > MAX_PRICE || rate == null || rate < 1) {
				throw invalid("정가는 가격보다 1% 이상 높고 10,000,000원 이하로 입력해 주세요. 할인하지 않으면 비워 두세요.");
			}
		}
		String description = request.description() == null ? "" : request.description().strip();
		if (description.length() > 5000) {
			throw invalid("설명은 5,000자까지 쓸 수 있습니다.");
		}
		ProductStatus status = parseStatus(request.status());
		if (request.madeToOrder() == null) {
			throw invalid("주문 후 제작 여부를 골라 주세요.");
		}
		if (request.displayOrder() == null || request.displayOrder() < 0
				|| request.displayOrder() > MAX_DISPLAY_ORDER) {
			throw invalid("노출 순서는 0~9,999로 입력해 주세요.");
		}

		List<String> mainImages = imagePaths(request.mainImages(), MAX_MAIN_IMAGES, "대표 사진은 10장까지 올릴 수 있습니다.");
		List<String> detailImages = imagePaths(request.detailImages(), MAX_DETAIL_IMAGES,
				"상세 이미지는 20장까지 올릴 수 있습니다.");
		if (status != ProductStatus.HIDDEN && mainImages.isEmpty()) {
			throw invalid("숨김이 아닌 상품은 대표 사진이 1장 이상 있어야 합니다.");
		}

		List<AdminProductRequest.Option> optionList = request.options();
		if (optionList == null || optionList.isEmpty() || optionList.size() > MAX_OPTIONS) {
			throw invalid("옵션은 1~50개로 입력해 주세요.");
		}
		Set<String> names = new HashSet<>();
		for (AdminProductRequest.Option option : optionList) {
			if (option == null || option.name() == null || option.extraPrice() == null || option.soldOut() == null) {
				throw invalid("옵션 정보를 다시 확인해 주세요.");
			}
			String optionName = option.name().strip();
			if (optionName.isEmpty() || optionName.length() > 100) {
				throw invalid("옵션명은 1~100자로 입력해 주세요.");
			}
			if (!names.add(optionName)) {
				throw invalid("옵션명 \"" + optionName + "\"이 겹칩니다.");
			}
			if (option.extraPrice() < 0 || option.extraPrice() > MAX_EXTRA_PRICE) {
				throw invalid("옵션 추가금은 0원~1,000,000원으로 입력해 주세요.");
			}
		}

		return new Valid(name, request.price(), listPrice, description, status, request.madeToOrder(), request.displayOrder(),
				categoryIds(request.categoryIds()), mainImages, detailImages, optionList, infoNotice(request.infoNotice()));
	}

	/** 상품 정보 고시 (P-09). 빠뜨리면 빈 목록으로 봅니다. 앞뒤 공백은 지웁니다. */
	private static List<InfoNoticeItem> infoNotice(List<InfoNoticeItem> items) {
		if (items == null) {
			return List.of();
		}
		if (items.size() > MAX_INFO_NOTICES) {
			throw invalid("상품 정보 고시는 30개까지 입력할 수 있습니다.");
		}
		List<InfoNoticeItem> cleaned = new ArrayList<>();
		for (InfoNoticeItem item : items) {
			String label = item == null || item.label() == null ? "" : item.label().strip();
			String value = item == null || item.value() == null ? "" : item.value().strip();
			if (label.isEmpty() || label.length() > 50) {
				throw invalid("상품 정보 고시의 항목명은 1~50자로 입력해 주세요.");
			}
			if (value.isEmpty() || value.length() > 500) {
				throw invalid("상품 정보 고시 \"" + label + "\"의 내용은 1~500자로 입력해 주세요.");
			}
			cleaned.add(new InfoNoticeItem(label, value));
		}
		return cleaned;
	}

	private static ProductStatus parseStatus(String value) {
		try {
			return ProductStatus.valueOf(value == null ? "" : value);
		}
		catch (IllegalArgumentException e) {
			throw invalid("판매 상태를 골라 주세요.");
		}
	}

	private static List<String> imagePaths(List<String> paths, int max, String tooManyMessage) {
		if (paths == null) {
			return List.of();
		}
		if (paths.size() > max) {
			throw invalid(tooManyMessage);
		}
		for (String path : paths) {
			if (path == null || !IMAGE_PATH.matcher(path).matches() || path.contains("..")) {
				throw invalid("사진 정보를 다시 확인해 주세요. 사진을 다시 올려 주세요.");
			}
		}
		return paths;
	}

	private static ApiException invalid(String message) {
		return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
	}
}
