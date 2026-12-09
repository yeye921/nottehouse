package team.delete.notteroom.order.lookup;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import team.delete.notteroom.common.error.ApiException;
import team.delete.notteroom.order.CancelReason;
import team.delete.notteroom.order.Order;
import team.delete.notteroom.order.OrderItem;
import team.delete.notteroom.order.OrderItemRepository;
import team.delete.notteroom.order.OrderRepository;
import team.delete.notteroom.order.OrderStatus;
import team.delete.notteroom.order.returns.ReturnService;
import team.delete.notteroom.order.returns.ReturnViews;
import team.delete.notteroom.payment.PaymentRepository;
import team.delete.notteroom.payment.PaymentStatus;
import team.delete.notteroom.product.ProductService;

/** 주문 조회와 취소 신청 (O-11, PAY-09), 반품·교환 신청 (PAY-11), 회원의 내 주문 (M-12) */
@Service
public class OrderLookupService {

	private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");
	/** 고객에게 보이는 상태. 결제 대기·실패·확인 중은 명세 9장에서 "표시 안 함"입니다. */
	private static final Set<OrderStatus> VISIBLE = Set.of(OrderStatus.PAID, OrderStatus.PREPARING,
			OrderStatus.SHIPPED, OrderStatus.CANCEL_REQUESTED, OrderStatus.CANCELED);
	/** 고객이 취소를 신청할 수 있는 상태. 발송 후에는 반품·교환 신청으로 받습니다. */
	private static final Set<OrderStatus> CANCELABLE = Set.of(OrderStatus.PAID, OrderStatus.PREPARING);

	private final OrderRepository orders;
	private final OrderItemRepository orderItems;
	private final PaymentRepository payments;
	private final ProductService products;
	private final ReturnService returns;

	public OrderLookupService(OrderRepository orders, OrderItemRepository orderItems, PaymentRepository payments,
			ProductService products, ReturnService returns) {
		this.orders = orders;
		this.orderItems = orderItems;
		this.payments = payments;
		this.products = products;
		this.returns = returns;
	}

	@Transactional(readOnly = true)
	public OrderLookupResponse lookup(String orderNumber, String phone) {
		return toResponse(findOwned(orderNumber, phone));
	}

	@Transactional(readOnly = true)
	public MemberOrderListResponse memberOrders(long memberId) {
		List<Order> found = orders.findByMemberIdAndStatusInOrderByCreatedAtDescIdDesc(memberId, VISIBLE);
		// 주문마다 첫 번째 상품을 골라 그 상품의 대표 사진을 씁니다.
		Map<Long, Long> firstProductByOrder = new LinkedHashMap<>();
		for (OrderItem item : orderItems.findByOrderIdInOrderByIdAsc(found.stream().map(Order::getId).toList())) {
			firstProductByOrder.putIfAbsent(item.getOrderId(), item.getProductId());
		}
		Map<Long, String> thumbnails = products.thumbnailsOf(Set.copyOf(firstProductByOrder.values()));
		return new MemberOrderListResponse(found.stream()
				.map(order -> new MemberOrderListResponse.Summary(order.getOrderNumber(), order.getStatus(),
						seoul(order.getCreatedAt()), order.getOrderName(), order.getTotalAmount(),
						thumbnails.get(firstProductByOrder.get(order.getId()))))
				.toList());
	}

	@Transactional(readOnly = true)
	public OrderLookupResponse memberOrder(long memberId, String orderNumber) {
		return toResponse(findMemberOrder(memberId, orderNumber)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "주문을 찾을 수 없습니다.")));
	}

	static final int MAX_REASON_DETAIL_LENGTH = 100;

	/** 로그인한 회원이 자기 회원 주문을 보내면 휴대폰 번호를 보지 않습니다. 그 밖에는 번호가 맞아야 합니다. */
	@Transactional
	public OrderLookupResponse requestCancel(String orderNumber, String phone, String reasonValue,
			String reasonDetailValue, Long memberId) {
		Order order = findForCustomer(orderNumber, phone, memberId);
		CancelReason reason = reason(reasonValue);
		String reasonDetail = reasonDetail(reason, reasonDetailValue);
		if (order.getStatus() == OrderStatus.CANCEL_REQUESTED) {
			// 두 번 눌러도 처음 신청 그대로 둡니다.
			return toResponse(order);
		}
		if (!CANCELABLE.contains(order.getStatus())) {
			throw notCancelable();
		}
		if (orders.requestCancel(order.getId(), order.getStatus(), OrderStatus.CANCEL_REQUESTED, reason, reasonDetail,
				OffsetDateTime.now()) == 0) {
			// 그 사이 상태가 바뀌었습니다. 이미 취소 요청이 되었으면 그대로 돌려줍니다.
			Order current = orders.findById(order.getId()).orElseThrow();
			if (current.getStatus() != OrderStatus.CANCEL_REQUESTED) {
				throw notCancelable();
			}
			return toResponse(current);
		}
		return toResponse(orders.findById(order.getId()).orElseThrow());
	}

	/** 반품·교환 사진 한 장을 올립니다. 주인 확인은 취소 신청과 같습니다. (PAY-11) */
	public String uploadReturnPhoto(String orderNumber, String phone, Long memberId, MultipartFile file) {
		return returns.uploadPhoto(findForCustomer(orderNumber, phone, memberId), file);
	}

	/** 반품·교환 신청. 주인 확인은 취소 신청과 같습니다. (PAY-11) */
	@Transactional
	public OrderLookupResponse requestReturn(String orderNumber, String phone, Long memberId,
			ReturnService.Command command) {
		Order order = findForCustomer(orderNumber, phone, memberId);
		returns.request(order, orderItems.findByOrderId(order.getId()), command);
		return toResponse(order);
	}

	/** 로그인한 회원이 자기 회원 주문을 보내면 휴대폰 번호를 보지 않습니다. 그 밖에는 번호가 맞아야 합니다. */
	private Order findForCustomer(String orderNumber, String phone, Long memberId) {
		Optional<Order> memberOrder = memberId == null ? Optional.empty() : findMemberOrder(memberId, orderNumber);
		return memberOrder.isPresent() ? memberOrder.get() : findOwned(orderNumber, phone);
	}

	/**
	 * 주문번호와 주문자 휴대폰 번호가 모두 맞고 고객에게 보이는 상태인 주문.
	 * 어느 쪽이 틀렸는지 알려주지 않습니다. 남의 주문번호를 알아내는 데 쓰이지 않게 하기 위해서입니다.
	 */
	private Order findOwned(String orderNumber, String phone) {
		String number = orderNumber == null ? "" : orderNumber.strip().toUpperCase();
		String digits = phone == null ? "" : phone.replaceAll("\\D", "");
		if (number.isEmpty() || digits.isEmpty()) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "주문번호와 휴대폰 번호를 입력해 주세요.");
		}
		Optional<Order> found = orders.findByOrderNumber(number);
		if (found.isEmpty() || !found.get().getOrderer().phone().equals(digits)
				|| !VISIBLE.contains(found.get().getStatus())) {
			throw new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "주문번호와 휴대폰 번호를 확인해 주세요.");
		}
		return found.get();
	}

	private Optional<Order> findMemberOrder(long memberId, String orderNumber) {
		String number = orderNumber == null ? "" : orderNumber.strip().toUpperCase();
		return orders.findByOrderNumber(number)
				.filter(order -> order.getMemberId() != null && order.getMemberId() == memberId)
				.filter(order -> VISIBLE.contains(order.getStatus()));
	}

	private OrderLookupResponse toResponse(Order order) {
		Order.Shipping shipping = order.getShipping();
		List<OrderItem> items = orderItems.findByOrderId(order.getId());
		Map<Long, String> thumbnails = products
				.thumbnailsOf(items.stream().map(OrderItem::getProductId).filter(id -> id != null).distinct().toList());
		String paymentMethod = payments.findByOrderId(order.getId())
				.filter(payment -> payment.getStatus() == PaymentStatus.DONE).map(payment -> payment.getMethod())
				.orElse(null);
		ReturnViews.CustomerSummary returnSummary = returns.customerSummary(order, items);
		return new OrderLookupResponse(order.getOrderNumber(), order.getStatus(), seoul(order.getCreatedAt()),
				order.getOrderName(), order.isMadeToOrder(),
				items.stream()
						.map(item -> new OrderLookupResponse.Item(item.getId(), item.getProductId(),
								item.getProductName(), item.getOptionName(), item.getUnitPrice(), item.getQuantity(),
								item.getUnitPrice() * item.getQuantity(), thumbnails.get(item.getProductId()),
								returnSummary.returnableQuantities().getOrDefault(item.getId(), 0)))
						.toList(),
				order.getItemsAmount(), order.getCouponDiscount(), order.getShippingFee(), order.getTotalAmount(),
				paymentMethod,
				new OrderLookupResponse.Shipping(shipping.recipientName(), maskPhone(shipping.recipientPhone()),
						shipping.postalCode(), shipping.address1(), shipping.address2(), shipping.memo()),
				order.getCourier(), order.getTrackingNumber(), seoul(order.getShippedAt()), order.getCancelReason(),
				order.getCancelReasonDetail(), seoul(order.getCancelRequestedAt()), CANCELABLE.contains(order.getStatus()),
				returnSummary.returnable(), returnSummary.returns());
	}

	/** 010-****-5678 형태. 가운데 자리를 가립니다. */
	static String maskPhone(String digits) {
		if (digits == null || digits.length() < 10) {
			return "***";
		}
		String middle = "*".repeat(digits.length() - 7);
		return digits.substring(0, 3) + "-" + middle + "-" + digits.substring(digits.length() - 4);
	}

	private static CancelReason reason(String value) {
		try {
			return CancelReason.valueOf(value == null ? "" : value);
		}
		catch (IllegalArgumentException e) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "취소 사유를 골라 주세요.");
		}
	}

	/** "기타"일 때만 직접 쓴 사유를 받고 필수로 둡니다. 다른 사유와 함께 오면 버립니다. */
	private static String reasonDetail(CancelReason reason, String value) {
		if (reason != CancelReason.OTHER) {
			return null;
		}
		String detail = value == null ? "" : value.strip();
		if (detail.isEmpty() || detail.length() > MAX_REASON_DETAIL_LENGTH) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "기타 사유를 100자 안에서 입력해 주세요.");
		}
		return detail;
	}

	private static OffsetDateTime seoul(OffsetDateTime time) {
		return time == null ? null : time.atZoneSameInstant(ZONE).toOffsetDateTime();
	}

	private static ApiException notCancelable() {
		return new ApiException(HttpStatus.CONFLICT, "ORDER_NOT_CANCELABLE",
				"이미 발송되었거나 취소된 주문이라 취소를 신청할 수 없습니다. 발송된 주문은 반품·교환을 신청해 주세요.");
	}
}
