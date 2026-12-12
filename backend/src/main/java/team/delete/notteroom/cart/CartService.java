package team.delete.notteroom.cart;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import team.delete.notteroom.cart.CartCheckResponse.UnavailableReason;
import team.delete.notteroom.common.error.ApiException;
import team.delete.notteroom.product.Product;
import team.delete.notteroom.product.ProductOption;
import team.delete.notteroom.product.ProductOptionRepository;
import team.delete.notteroom.product.ProductRepository;
import team.delete.notteroom.product.ProductService;
import team.delete.notteroom.product.ProductStatus;
import team.delete.notteroom.setting.ShopSettingRepository;

@Service
@Transactional(readOnly = true)
public class CartService {

	static final int MIN_QUANTITY = 1;
	static final int MAX_QUANTITY = 10;
	/** 한 번에 확인하는 항목 수의 상한. 정상적인 장바구니가 닿지 않을 만큼 넉넉하게 둡니다. */
	static final int MAX_ITEMS = 100;

	private final ProductRepository products;
	private final ProductOptionRepository options;
	private final ProductService productService;
	private final ShopSettingRepository settings;

	public CartService(ProductRepository products, ProductOptionRepository options, ProductService productService,
			ShopSettingRepository settings) {
		this.products = products;
		this.options = options;
		this.productService = productService;
		this.settings = settings;
	}

	/** 담긴 항목을 DB의 현재 가격과 품절 여부로 다시 계산합니다. 요청과 같은 순서로 돌려줍니다. (C-04, C-05) */
	public CartCheckResponse check(CartCheckRequest request) {
		List<CartCheckRequest.Item> requested = validated(request);

		List<Long> productIds = requested.stream().map(CartCheckRequest.Item::productId).distinct().toList();
		Map<Long, Product> productById = products.findByIdInAndStatusNotAndDeletedFalse(productIds, ProductStatus.HIDDEN).stream()
				.collect(Collectors.toMap(Product::getId, Function.identity()));
		Map<Long, ProductOption> optionById = options
				.findAllById(requested.stream().map(CartCheckRequest.Item::optionId).distinct().toList()).stream()
				.collect(Collectors.toMap(ProductOption::getId, Function.identity()));
		Map<Long, String> thumbnails = productService.thumbnailsOf(productById.keySet());

		List<CartCheckResponse.Item> items = requested.stream().map(item -> {
			Product product = productById.get(item.productId());
			ProductOption option = optionById.get(item.optionId());
			// 지운 옵션이나 다른 상품의 옵션 번호를 보낸 경우도 없는 항목으로 봅니다.
			if (product == null || option == null || option.isDeleted()
					|| !Objects.equals(option.getProductId(), product.getId())) {
				return notFound(item);
			}
			int unitPrice = product.getPrice() + option.getExtraPrice();
			// 옵션 추가금은 할인하지 않으므로 정가에도 그대로 더합니다. (P-10)
			Integer listUnitPrice = product.getListPrice() == null ? null
					: product.getListPrice() + option.getExtraPrice();
			boolean soldOut = product.getStatus() == ProductStatus.SOLD_OUT || option.isSoldOut();
			return new CartCheckResponse.Item(item.productId(), item.optionId(), item.quantity(), product.getName(),
					option.getName(), thumbnails.getOrDefault(product.getId(), ""), unitPrice, listUnitPrice,
					unitPrice * item.quantity(), product.isMadeToOrder(), !soldOut,
					soldOut ? UnavailableReason.SOLD_OUT : null);
		}).toList();

		// 살 수 있는 항목만 더합니다.
		int itemsAmount = items.stream().filter(CartCheckResponse.Item::available)
				.mapToInt(CartCheckResponse.Item::lineAmount).sum();
		int shippingFee = settings.get().shippingFeeFor(itemsAmount);
		return new CartCheckResponse(items, itemsAmount, shippingFee, itemsAmount + shippingFee);
	}

	private static List<CartCheckRequest.Item> validated(CartCheckRequest request) {
		if (request == null || request.items() == null || request.items().size() > MAX_ITEMS) {
			throw invalidRequest();
		}
		for (CartCheckRequest.Item item : request.items()) {
			if (item == null || item.productId() == null || item.optionId() == null || item.quantity() == null) {
				throw invalidRequest();
			}
			if (item.quantity() < MIN_QUANTITY || item.quantity() > MAX_QUANTITY) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_QUANTITY", "수량은 1~10개까지 담을 수 있습니다.");
			}
		}
		return request.items();
	}

	private static ApiException invalidRequest() {
		return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "장바구니 내용을 다시 확인해 주세요.");
	}

	/** 삭제·숨김 항목은 이름과 사진을 빈 문자열, 금액을 0으로 돌려줍니다. (docs/api.md 장바구니 확인) */
	private static CartCheckResponse.Item notFound(CartCheckRequest.Item item) {
		return new CartCheckResponse.Item(item.productId(), item.optionId(), item.quantity(), "", "", "", 0, null, 0,
				false, false, UnavailableReason.NOT_FOUND);
	}
}
