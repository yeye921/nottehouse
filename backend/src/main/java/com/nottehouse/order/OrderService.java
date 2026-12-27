package com.nottehouse.order;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import com.nottehouse.common.error.ApiException;
import com.nottehouse.coupon.CouponService;
import com.nottehouse.product.Product;
import com.nottehouse.product.ProductOption;
import com.nottehouse.product.ProductOptionRepository;
import com.nottehouse.product.ProductRepository;
import com.nottehouse.product.ProductStatus;
import com.nottehouse.setting.ShopSettingRepository;

@Service
public class OrderService {

	static final int MIN_QUANTITY = 1;
	static final int MAX_QUANTITY = 10;
	static final int MAX_ITEMS = 50;
	/**
	 * 상품 금액 합계의 상한. 금액은 int 로 저장하므로, 최대 배송비(관리자 설정 상한 10만 원)를 더해도
	 * int 를 넘지 않는 값까지만 받습니다.
	 */
	static final long MAX_ITEMS_AMOUNT = Integer.MAX_VALUE - 100_000L;
	/** 토스 결제창의 주문 이름 길이 제한 */
	static final int MAX_ORDER_NAME_LENGTH = 100;

	private static final Pattern MOBILE_PHONE = Pattern.compile("01\\d{8,9}");
	private static final Pattern EMAIL = Pattern.compile("[^\\s@]+@[^\\s@]+\\.[^\\s@]+");
	private static final Pattern POSTAL_CODE = Pattern.compile("\\d{5}");

	private final OrderRepository orders;
	private final OrderItemRepository orderItems;
	private final ProductRepository products;
	private final ProductOptionRepository options;
	private final ShopSettingRepository settings;
	private final OrderNumberGenerator orderNumbers;
	private final TransactionTemplate transaction;
	private final CouponService coupons;

	public OrderService(OrderRepository orders, OrderItemRepository orderItems, ProductRepository products,
			ProductOptionRepository options, ShopSettingRepository settings, OrderNumberGenerator orderNumbers,
			TransactionTemplate transaction, CouponService coupons) {
		this.coupons = coupons;
		this.orders = orders;
		this.orderItems = orderItems;
		this.products = products;
		this.options = options;
		this.settings = settings;
		this.orderNumbers = orderNumbers;
		this.transaction = transaction;
	}

	public record Created(CreateOrderResponse response, boolean isNew) {
	}

	/**
	 * "결제 대기" 주문을 만듭니다. 같은 idempotencyKey의 주문이 있으면 새로 만들지 않고 그 주문을 돌려줍니다. (O-09, PAY-04)
	 * memberId 는 로그인한 회원의 번호이고, 비회원이면 null 입니다.
	 */
	public Created create(CreateOrderRequest request, Long memberId) {
		String key = requireKey(request);
		Optional<Order> existing = orders.findByIdempotencyKey(key);
		if (existing.isPresent()) {
			return new Created(CreateOrderResponse.of(existing.get()), false);
		}

		Order.Orderer orderer = validatedOrderer(request.orderer());
		Order.Shipping shipping = validatedShipping(request.shipping());
		List<CreateOrderRequest.Item> items = validatedItems(request.items());
		requireAgreements(request.agreements(), memberId != null);
		if (request.memberCouponId() != null && memberId == null) {
			throw new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_REQUIRED", "쿠폰은 로그인 후 사용할 수 있습니다.");
		}

		try {
			Order order = transaction.execute(status -> insert(key, memberId, orderer, shipping, items,
					request.memberCouponId()));
			return new Created(CreateOrderResponse.of(order), true);
		}
		catch (DataIntegrityViolationException e) {
			// 같은 키의 요청이 동시에 와서 다른 쪽이 먼저 만든 경우입니다. 그 주문을 돌려줍니다.
			Order winner = orders.findByIdempotencyKey(key).orElseThrow(() -> e);
			return new Created(CreateOrderResponse.of(winner), false);
		}
	}

	/** 주문에 담긴 상품이 지금도 모두 살 수 있는 상태인지 확인합니다. 승인 직전에 씁니다. (PAY-05) */
	public boolean allItemsAvailable(Long orderId) {
		List<OrderItem> items = orderItems.findByOrderId(orderId);
		Map<Long, Product> productById = productsOf(items.stream().map(OrderItem::getProductId).toList());
		Map<Long, ProductOption> optionById = optionsOf(items.stream().map(OrderItem::getOptionId).toList());
		return items.stream()
				.allMatch(item -> isAvailable(productById.get(item.getProductId()), optionById.get(item.getOptionId())));
	}

	private Order insert(String key, Long memberId, Order.Orderer orderer, Order.Shipping shipping,
			List<CreateOrderRequest.Item> items, Long memberCouponId) {
		Map<Long, Product> productById = productsOf(items.stream().map(CreateOrderRequest.Item::productId).toList());
		Map<Long, ProductOption> optionById = optionsOf(items.stream().map(CreateOrderRequest.Item::optionId).toList());

		// 금액은 요청이 아니라 DB의 가격과 옵션 추가금으로 계산합니다.
		// 줄마다 더하다 int 를 넘어 작은 금액이 되지 않도록 long 으로 더하고 상한을 확인합니다.
		long itemsTotal = 0;
		boolean madeToOrder = false;
		for (CreateOrderRequest.Item item : items) {
			Product product = productById.get(item.productId());
			ProductOption option = optionById.get(item.optionId());
			if (!isAvailable(product, option)) {
				throw new ApiException(HttpStatus.CONFLICT, "ITEM_UNAVAILABLE",
						"품절이거나 판매가 종료된 상품이 있습니다. 장바구니를 확인해 주세요.");
			}
			itemsTotal += (long) (product.getPrice() + option.getExtraPrice()) * item.quantity();
			madeToOrder |= product.isMadeToOrder();
		}
		if (itemsTotal > MAX_ITEMS_AMOUNT) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "ORDER_AMOUNT_TOO_LARGE",
					"한 번에 주문할 수 있는 금액을 넘었습니다. 나눠서 주문해 주세요.");
		}
		int itemsAmount = (int) itemsTotal;
		// 배송비는 쿠폰 적용 전 상품 금액으로 판단합니다. (O-05)
		int shippingFee = settings.get().shippingFeeFor(itemsAmount);
		// 쿠폰은 여기서 확인과 계산만 하고, 사용 처리는 결제 승인 때 합니다. (O-06, PAY-06)
		CouponService.Applied coupon = memberCouponId == null ? null
				: coupons.apply(memberId, memberCouponId, itemsAmount, shippingFee);
		String orderName = orderName(productById.get(items.get(0).productId()).getName(), items.size());

		Order order = orders.save(new Order(newOrderNumber(), key, memberId, orderer, shipping, orderName, madeToOrder,
				itemsAmount, shippingFee, coupon));
		List<OrderItem> rows = new ArrayList<>();
		for (CreateOrderRequest.Item item : items) {
			Product product = productById.get(item.productId());
			ProductOption option = optionById.get(item.optionId());
			rows.add(new OrderItem(order.getId(), product.getId(), option.getId(), product.getName(),
					option.getName(), product.getPrice() + option.getExtraPrice(), item.quantity()));
		}
		orderItems.saveAll(rows);
		// 고유 제약 위반을 이 트랜잭션 안에서 드러나게 합니다.
		orders.flush();
		return order;
	}

	private Map<Long, Product> productsOf(List<Long> ids) {
		return products.findByIdInAndStatusNotAndDeletedFalse(ids, ProductStatus.HIDDEN).stream()
				.collect(Collectors.toMap(Product::getId, Function.identity()));
	}

	private Map<Long, ProductOption> optionsOf(List<Long> ids) {
		return options.findAllById(ids).stream()
				.collect(Collectors.toMap(ProductOption::getId, Function.identity()));
	}

	/** 숨김·삭제가 아니고, 옵션이 그 상품의 것이며, 상품과 옵션 모두 품절이 아니어야 살 수 있습니다. */
	private static boolean isAvailable(Product product, ProductOption option) {
		return product != null && option != null && !option.isDeleted()
				&& Objects.equals(option.getProductId(), product.getId())
				&& product.getStatus() == ProductStatus.ON_SALE && !option.isSoldOut();
	}

	private String newOrderNumber() {
		String number = orderNumbers.generate();
		while (orders.existsByOrderNumber(number)) {
			number = orderNumbers.generate();
		}
		return number;
	}

	/** 상품이 하나면 상품명, 여럿이면 "첫 상품명 외 N건" */
	static String orderName(String firstProductName, int itemCount) {
		String suffix = itemCount > 1 ? " 외 " + (itemCount - 1) + "건" : "";
		int maxNameLength = MAX_ORDER_NAME_LENGTH - suffix.length();
		String name = firstProductName.length() > maxNameLength ? firstProductName.substring(0, maxNameLength)
				: firstProductName;
		return name + suffix;
	}

	private static String requireKey(CreateOrderRequest request) {
		if (request == null) {
			throw invalid("주문 내용을 다시 확인해 주세요.");
		}
		return text(request.idempotencyKey(), 100, "주문 정보를 다시 확인해 주세요.");
	}

	private static Order.Orderer validatedOrderer(CreateOrderRequest.Orderer orderer) {
		if (orderer == null) {
			throw invalid("주문자 정보를 입력해 주세요.");
		}
		return new Order.Orderer(text(orderer.name(), 50, "주문자 이름을 확인해 주세요."),
				matching(orderer.phone(), MOBILE_PHONE, 11, "주문자 휴대폰 번호를 확인해 주세요."),
				matching(orderer.email(), EMAIL, 100, "주문자 이메일 주소를 확인해 주세요."));
	}

	private static Order.Shipping validatedShipping(CreateOrderRequest.Shipping shipping) {
		if (shipping == null) {
			throw invalid("배송지 정보를 입력해 주세요.");
		}
		return new Order.Shipping(text(shipping.recipientName(), 50, "받는 사람 이름을 확인해 주세요."),
				matching(shipping.recipientPhone(), MOBILE_PHONE, 11, "받는 사람 휴대폰 번호를 확인해 주세요."),
				matching(shipping.postalCode(), POSTAL_CODE, 5, "우편번호를 확인해 주세요."),
				text(shipping.address1(), 200, "주소를 확인해 주세요."),
				optionalText(shipping.address2(), 200, "상세 주소가 너무 깁니다."),
				optionalText(shipping.memo(), 100, "배송 메모는 100자까지 쓸 수 있습니다."));
	}

	private static List<CreateOrderRequest.Item> validatedItems(List<CreateOrderRequest.Item> items) {
		if (items == null || items.isEmpty() || items.size() > MAX_ITEMS) {
			throw invalid("주문할 상품을 다시 확인해 주세요.");
		}
		Set<String> seen = new HashSet<>();
		for (CreateOrderRequest.Item item : items) {
			if (item == null || item.productId() == null || item.optionId() == null || item.quantity() == null
					|| !seen.add(item.productId() + ":" + item.optionId())) {
				throw invalid("주문할 상품을 다시 확인해 주세요.");
			}
			if (item.quantity() < MIN_QUANTITY || item.quantity() > MAX_QUANTITY) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_QUANTITY", "수량은 1~10개까지 주문할 수 있습니다.");
			}
		}
		return items;
	}

	/** 주문 확인·결제 동의는 모두에게, 개인정보 수집·이용 동의는 비회원에게만 받습니다. 회원은 가입할 때 동의했습니다. (O-08) */
	private static void requireAgreements(CreateOrderRequest.Agreements agreements, boolean member) {
		if (agreements == null || !Boolean.TRUE.equals(agreements.orderConfirm())
				|| (!member && !Boolean.TRUE.equals(agreements.guestPrivacy()))) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "AGREEMENT_REQUIRED", "필수 동의 항목에 동의해 주세요.");
		}
	}

	private static String text(String value, int maxLength, String message) {
		String trimmed = value == null ? "" : value.strip();
		if (trimmed.isEmpty() || trimmed.length() > maxLength) {
			throw invalid(message);
		}
		return trimmed;
	}

	private static String optionalText(String value, int maxLength, String message) {
		String trimmed = value == null ? "" : value.strip();
		if (trimmed.length() > maxLength) {
			throw invalid(message);
		}
		return trimmed;
	}

	private static String matching(String value, Pattern pattern, int maxLength, String message) {
		String trimmed = text(value, maxLength, message);
		if (!pattern.matcher(trimmed).matches()) {
			throw invalid(message);
		}
		return trimmed;
	}

	private static ApiException invalid(String message) {
		return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
	}
}
