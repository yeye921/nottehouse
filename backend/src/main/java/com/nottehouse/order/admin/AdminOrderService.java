package com.nottehouse.order.admin;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nottehouse.common.error.ApiException;
import com.nottehouse.coupon.MemberCouponRepository;
import com.nottehouse.order.Order;
import com.nottehouse.order.OrderItem;
import com.nottehouse.order.OrderItemRepository;
import com.nottehouse.order.OrderRepository;
import com.nottehouse.order.OrderStatus;
import com.nottehouse.order.returns.ReturnService;
import com.nottehouse.order.returns.ReturnViews;
import com.nottehouse.payment.PaymentRepository;
import com.nottehouse.payment.PaymentStatus;

/** 관리자 주문 관리 (A-05, A-06, A-07), 반품·교환 처리 (A-14) */
@Service
public class AdminOrderService {

	static final int PAGE_SIZE = 20;
	private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");
	private static final Pattern TRACKING_NUMBER = Pattern.compile("[A-Za-z0-9-]{1,30}");

	/** 목록 탭에 쓰는 상태. 결제 대기·결제 실패는 결제까지 가지 못한 기록이라 넣지 않습니다. */
	private static final List<OrderStatus> LISTED = List.of(OrderStatus.PAID, OrderStatus.PREPARING,
			OrderStatus.SHIPPED, OrderStatus.CANCEL_REQUESTED, OrderStatus.CANCELED, OrderStatus.CONFIRMING);
	/** status 없이 부를 때 보이는 상태. 확인 중은 따로 걸러 봅니다. */
	private static final List<OrderStatus> DEFAULT_LISTED = LISTED.stream()
			.filter(status -> status != OrderStatus.CONFIRMING).toList();
	/** 송장을 입력할 수 있는 상태 */
	private static final Set<OrderStatus> TRACKING_EDITABLE = Set.of(OrderStatus.PAID, OrderStatus.PREPARING,
			OrderStatus.SHIPPED);
	/** 한 단계씩만 바꿉니다. 잘못 누른 것을 고칠 수 있게 한 단계 되돌리기도 허용합니다. */
	private static final Map<OrderStatus, Set<OrderStatus>> TRANSITIONS = Map.of(
			OrderStatus.PAID, Set.of(OrderStatus.PREPARING),
			OrderStatus.PREPARING, Set.of(OrderStatus.SHIPPED, OrderStatus.PAID),
			OrderStatus.SHIPPED, Set.of(OrderStatus.PREPARING));

	private final OrderRepository orders;
	private final OrderItemRepository orderItems;
	private final PaymentRepository payments;
	private final ReturnService returns;
	private final MemberCouponRepository memberCoupons;

	public AdminOrderService(OrderRepository orders, OrderItemRepository orderItems, PaymentRepository payments,
			ReturnService returns, MemberCouponRepository memberCoupons) {
		this.memberCoupons = memberCoupons;
		this.orders = orders;
		this.orderItems = orderItems;
		this.payments = payments;
		this.returns = returns;
	}

	/** returns 가 OPEN 이면 처리 중인 반품·교환 신청이 있는 주문만 봅니다. 이때 status 는 보지 않습니다. */
	@Transactional(readOnly = true)
	public AdminOrderListResponse list(String status, String q, Integer page, String returnsFilter) {
		boolean openReturnsOnly = returnsFilter != null && !returnsFilter.isBlank();
		if (openReturnsOnly && !"OPEN".equals(returnsFilter)) {
			throw invalid("반품·교환 조건을 다시 확인해 주세요.");
		}
		int pageNumber = page == null || page < 1 ? 1 : page;
		String query = q == null ? "" : q.strip().toUpperCase();
		PageRequest pageRequest = PageRequest.of(pageNumber - 1, PAGE_SIZE);

		Page<Order> found;
		if (openReturnsOnly) {
			found = returns.ordersWithOpenReturn(query, pageRequest);
		}
		else {
			List<OrderStatus> statuses = status == null || status.isBlank() ? DEFAULT_LISTED : List.of(listed(status));
			found = orders.findByStatusInAndOrderNumberContainingOrderByCreatedAtDescIdDesc(statuses, query,
					pageRequest);
		}
		Map<OrderStatus, Long> counts = new EnumMap<>(OrderStatus.class);
		LISTED.forEach(listed -> counts.put(listed, 0L));
		orders.countByStatus(LISTED).forEach(count -> counts.put(count.getStatus(), count.getCount()));
		Map<Long, ReturnViews.Open> openReturns = returns
				.openByOrderIds(found.getContent().stream().map(Order::getId).toList());

		return new AdminOrderListResponse(found.getContent().stream()
				.map(order -> new AdminOrderListResponse.Item(order.getOrderNumber(), order.getStatus(),
						seoul(order.getCreatedAt()), order.getOrderer().name(), order.getOrderName(),
						order.getTotalAmount(), openReturns.get(order.getId())))
				.toList(), pageNumber, found.getTotalPages(), found.getTotalElements(), counts,
				returns.openOrderCount());
	}

	/** 반품·교환 회수 접수 (PAY-12) */
	@Transactional
	public AdminOrderDetailResponse collectReturn(String orderNumber, long returnId) {
		returns.collect(find(orderNumber), returnId);
		return toDetail(find(orderNumber));
	}

	/** 반품·교환 완료. 반품은 토스에서 환불한 금액을 함께 받습니다. (PAY-12) */
	@Transactional
	public AdminOrderDetailResponse completeReturn(String orderNumber, long returnId, Integer refundAmount) {
		returns.complete(find(orderNumber), returnId, refundAmount);
		return toDetail(find(orderNumber));
	}

	/** 반품·교환 거절 (PAY-12) */
	@Transactional
	public AdminOrderDetailResponse rejectReturn(String orderNumber, long returnId, String reason) {
		returns.reject(find(orderNumber), returnId, reason);
		return toDetail(find(orderNumber));
	}

	@Transactional(readOnly = true)
	public AdminOrderDetailResponse detail(String orderNumber) {
		return toDetail(find(orderNumber));
	}

	/** 송장을 먼저 저장한 뒤 상태를 바꿉니다. 둘 중 하나라도 안 되면 아무것도 바뀌지 않습니다. */
	@Transactional
	public AdminOrderDetailResponse update(String orderNumber, AdminOrderUpdateRequest request) {
		Order order = find(orderNumber);
		if (request == null || (request.status() == null && request.courier() == null
				&& request.trackingNumber() == null)) {
			throw invalid("바꿀 내용을 보내 주세요.");
		}
		OrderStatus from = order.getStatus();
		OrderStatus to = request.status() == null ? null : changeable(request.status());

		boolean trackingGiven = request.courier() != null || request.trackingNumber() != null;
		if (trackingGiven) {
			Courier courier = courier(request.courier());
			String trackingNumber = request.trackingNumber() == null ? "" : request.trackingNumber().strip();
			if (!TRACKING_NUMBER.matcher(trackingNumber).matches()) {
				throw invalid("송장번호는 영문·숫자·-로 30자까지 입력해 주세요.");
			}
			if (!TRACKING_EDITABLE.contains(from)) {
				throw invalidChange("이 주문은 송장을 입력할 수 없는 상태입니다.");
			}
			if (orders.updateTracking(order.getId(), courier.name(), trackingNumber, TRACKING_EDITABLE) == 0) {
				throw statusChanged();
			}
		}

		if (to != null && to != from) {
			if (!TRANSITIONS.getOrDefault(from, Set.of()).contains(to)) {
				throw invalidChange("이 상태로는 바꿀 수 없습니다. 한 단계씩만 바꿀 수 있습니다.");
			}
			// 명세 9장: 발송 완료는 송장 입력 후에 바꿉니다.
			if (to == OrderStatus.SHIPPED && !trackingGiven && order.getTrackingNumber() == null) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "TRACKING_REQUIRED", "송장을 먼저 입력해 주세요.");
			}
			OffsetDateTime shippedAt = to == OrderStatus.SHIPPED ? OffsetDateTime.now() : null;
			if (orders.changeStatusWithShippedAt(order.getId(), from, to, shippedAt) == 0) {
				throw statusChanged();
			}
		}
		return toDetail(find(orderNumber));
	}

	/** 취소 승인: 토스 상점관리자에서 환불한 뒤 누릅니다. 서버는 토스에 환불을 요청하지 않습니다. (PAY-10) */
	@Transactional
	public AdminOrderDetailResponse approveCancel(String orderNumber) {
		Order order = find(orderNumber);
		requireCancelRequested(order);
		if (orders.approveCancel(order.getId(), OrderStatus.CANCEL_REQUESTED, OrderStatus.CANCELED,
				OffsetDateTime.now()) == 0) {
			throw statusChanged();
		}
		// 쓴 쿠폰을 미사용으로 되돌립니다. 기간이 지났거나 탈퇴한 회원의 쿠폰은 되돌리지 않습니다. (CP-09)
		memberCoupons.restoreByOrder(order.getId(), LocalDate.now(ZONE));
		return toDetail(find(orderNumber));
	}

	/** 취소 거절: 취소 요청을 신청 전 상태로 되돌립니다. (A-08) */
	@Transactional
	public AdminOrderDetailResponse rejectCancel(String orderNumber) {
		Order order = find(orderNumber);
		requireCancelRequested(order);
		OrderStatus back = order.getCancelRequestedFrom() == null ? OrderStatus.PAID : order.getCancelRequestedFrom();
		if (orders.rejectCancel(order.getId(), OrderStatus.CANCEL_REQUESTED, back) == 0) {
			throw statusChanged();
		}
		return toDetail(find(orderNumber));
	}

	private static void requireCancelRequested(Order order) {
		if (order.getStatus() != OrderStatus.CANCEL_REQUESTED) {
			throw invalidChange("취소 요청 상태인 주문만 처리할 수 있습니다.");
		}
	}

	private Order find(String orderNumber) {
		return orders.findByOrderNumber(orderNumber == null ? "" : orderNumber)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "주문을 찾을 수 없습니다."));
	}

	private AdminOrderDetailResponse toDetail(Order order) {
		List<OrderItem> orderItemList = orderItems.findByOrderId(order.getId());
		List<AdminOrderDetailResponse.Item> items = orderItemList.stream()
				.map(item -> new AdminOrderDetailResponse.Item(item.getId(), item.getProductId(), item.getProductName(),
						item.getOptionName(), item.getUnitPrice(), item.getQuantity(),
						item.getUnitPrice() * item.getQuantity()))
				.toList();
		AdminOrderDetailResponse.Payment payment = payments.findByOrderId(order.getId())
				.filter(found -> found.getStatus() == PaymentStatus.DONE)
				.map(found -> new AdminOrderDetailResponse.Payment(found.getMethod(), seoul(found.getApprovedAt()),
						found.getPaymentKey()))
				.orElse(null);
		return new AdminOrderDetailResponse(order.getOrderNumber(), order.getStatus(), seoul(order.getCreatedAt()),
				order.getOrderName(), order.isMadeToOrder(), order.getOrderer(), order.getShipping(), items,
				order.getItemsAmount(), order.getCouponDiscount(),
				order.getCouponName() == null ? null
						: new AdminOrderDetailResponse.Coupon(order.getCouponName(), order.getCouponType()),
				order.getShippingFee(), order.getTotalAmount(),
				payment, order.getCourier(), order.getTrackingNumber(), seoul(order.getShippedAt()),
				order.getCancelReason(), order.getCancelReasonDetail(), seoul(order.getCancelRequestedAt()),
				seoul(order.getCanceledAt()), returns.adminViews(order, orderItemList));
	}

	private static OffsetDateTime seoul(OffsetDateTime time) {
		return time == null ? null : time.atZoneSameInstant(ZONE).toOffsetDateTime();
	}

	private static OrderStatus listed(String value) {
		return LISTED.stream().filter(status -> status.name().equals(value)).findFirst()
				.orElseThrow(() -> invalid("주문 상태를 다시 확인해 주세요."));
	}

	private static OrderStatus changeable(String value) {
		return TRANSITIONS.keySet().stream().filter(status -> status.name().equals(value)).findFirst()
				.orElseThrow(() -> invalid("바꿀 상태를 다시 확인해 주세요."));
	}

	private static Courier courier(String value) {
		try {
			return Courier.valueOf(value == null ? "" : value);
		}
		catch (IllegalArgumentException e) {
			throw invalid("택배사를 골라 주세요.");
		}
	}

	private static ApiException invalid(String message) {
		return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
	}

	private static ApiException invalidChange(String message) {
		return new ApiException(HttpStatus.CONFLICT, "INVALID_STATUS_CHANGE", message);
	}

	private static ApiException statusChanged() {
		return new ApiException(HttpStatus.CONFLICT, "ORDER_STATUS_CHANGED",
				"다른 곳에서 주문 상태가 바뀌었습니다. 새로고침해서 다시 확인해 주세요.");
	}
}
