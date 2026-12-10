package team.delete.notteroom.order.returns;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import team.delete.notteroom.common.error.ApiException;
import team.delete.notteroom.order.Order;
import team.delete.notteroom.order.OrderItem;
import team.delete.notteroom.order.OrderStatus;
import team.delete.notteroom.upload.ReturnPhotoStore;

/** 반품·교환 신청과 관리자 처리 (PAY-11, PAY-12, A-14). 주문을 찾고 주인을 확인하는 일은 부르는 쪽이 합니다. */
@Service
public class ReturnService {

	static final int MAX_DETAIL_LENGTH = 500;
	static final int MAX_PHOTOS = 3;
	static final int MAX_REJECT_REASON_LENGTH = 200;
	public static final String PHOTO_URL_PREFIX = "/api/admin/return-photos/";
	private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

	private final ReturnRequestRepository requests;
	private final ReturnRequestItemRepository requestItems;
	private final ReturnPhotoRepository photos;
	private final ReturnPhotoStore photoStore;

	public ReturnService(ReturnRequestRepository requests, ReturnRequestItemRepository requestItems,
			ReturnPhotoRepository photos, ReturnPhotoStore photoStore) {
		this.requests = requests;
		this.requestItems = requestItems;
		this.photos = photos;
		this.photoStore = photoStore;
	}

	public record ItemRequest(Long orderItemId, Integer quantity) {
	}

	public record Command(String type, String reason, String detail, List<ItemRequest> items,
			List<String> photoKeys) {
	}

	/** 신청에 붙일 사진 한 장을 저장하고 위치를 돌려줍니다. 발송 완료 주문만 받습니다. */
	public String uploadPhoto(Order order, MultipartFile file) {
		requireShipped(order);
		return photoStore.store(file);
	}

	/** 반품·교환 신청 (PAY-11) */
	@Transactional
	public void request(Order order, List<OrderItem> orderItems, Command command) {
		if (command == null) {
			throw invalid("신청 내용을 보내 주세요.");
		}
		ReturnType type = parse(ReturnType.class, command.type(), "반품인지 교환인지 골라 주세요.");
		ReturnReason reason = parse(ReturnReason.class, command.reason(), "사유를 골라 주세요.");
		String detail = detail(type, reason, command.detail());
		List<String> photoKeys = checkedPhotoKeys(command.photoKeys());
		Map<Long, Integer> wanted = wantedItems(command.items());

		requireShipped(order);
		List<ReturnRequest> existing = requests.findByOrderIdOrderByIdAsc(order.getId());
		if (existing.stream().anyMatch(found -> ReturnStatus.OPEN.contains(found.getStatus()))) {
			throw inProgress();
		}
		Map<Long, Integer> returnable = returnable(order, orderItems, existing);
		wanted.forEach((orderItemId, quantity) -> {
			Integer left = returnable.get(orderItemId);
			if (left == null) {
				throw invalid("이 주문의 상품이 아닙니다.");
			}
			if (quantity > left) {
				throw invalid("신청할 수 있는 수량을 넘었습니다. 새로고침해서 다시 확인해 주세요.");
			}
		});

		ReturnRequest saved;
		try {
			saved = requests.saveAndFlush(new ReturnRequest(order.getId(), type, reason, detail, OffsetDateTime.now()));
		}
		catch (DataIntegrityViolationException e) {
			// 같은 주문으로 신청이 동시에 와서 DB가 하나만 통과시켰습니다.
			throw inProgress();
		}
		Long requestId = saved.getId();
		requestItems.saveAll(wanted.entrySet().stream()
				.map(entry -> new ReturnRequestItem(requestId, entry.getKey(), entry.getValue())).toList());
		List<ReturnPhoto> newPhotos = new ArrayList<>();
		for (int i = 0; i < photoKeys.size(); i++) {
			newPhotos.add(new ReturnPhoto(requestId, photoKeys.get(i), i + 1));
		}
		photos.saveAll(newPhotos);
	}

	@Transactional(readOnly = true)
	public ReturnViews.CustomerSummary customerSummary(Order order, List<OrderItem> orderItems) {
		List<ReturnRequest> found = requests.findByOrderIdOrderByIdAsc(order.getId());
		Map<Long, List<ReturnViews.Item>> items = items(found, orderItems);
		Map<Long, List<String>> photoKeys = photoKeys(found);
		List<ReturnViews.Customer> views = found.stream()
				.map(request -> new ReturnViews.Customer(request.getId(), request.getType(), request.getReason(),
						request.getDetail(), request.getStatus(), items.getOrDefault(request.getId(), List.of()),
						photoKeys.getOrDefault(request.getId(), List.of()).size(), request.getRejectReason(),
						request.getRefundAmount(), seoul(request.getRequestedAt())))
				.toList();
		Map<Long, Integer> returnable = returnable(order, orderItems, found);
		boolean open = found.stream().anyMatch(request -> ReturnStatus.OPEN.contains(request.getStatus()));
		boolean canRequest = order.getStatus() == OrderStatus.SHIPPED && !open
				&& returnable.values().stream().anyMatch(left -> left > 0);
		return new ReturnViews.CustomerSummary(views, returnable, canRequest);
	}

	@Transactional(readOnly = true)
	public List<ReturnViews.Admin> adminViews(Order order, List<OrderItem> orderItems) {
		List<ReturnRequest> found = requests.findByOrderIdOrderByIdAsc(order.getId());
		Map<Long, List<ReturnViews.Item>> items = items(found, orderItems);
		Map<Long, List<String>> photoKeys = photoKeys(found);
		return found.stream()
				.map(request -> new ReturnViews.Admin(request.getId(), request.getType(), request.getReason(),
						request.getDetail(), request.getStatus(), items.getOrDefault(request.getId(), List.of()),
						photoKeys.getOrDefault(request.getId(), List.of()).stream().map(key -> PHOTO_URL_PREFIX + key)
								.toList(),
						request.getRejectReason(), request.getRefundAmount(), seoul(request.getRequestedAt()),
						seoul(request.getCollectingAt()), seoul(request.getCompletedAt()),
						seoul(request.getRejectedAt())))
				.toList();
	}

	/** 주문 번호 → 처리 중인 신청. 없는 주문은 담지 않습니다. */
	@Transactional(readOnly = true)
	public Map<Long, ReturnViews.Open> openByOrderIds(Collection<Long> orderIds) {
		if (orderIds.isEmpty()) {
			return Map.of();
		}
		return requests.findByOrderIdInAndStatusIn(orderIds, ReturnStatus.OPEN).stream()
				.collect(Collectors.toMap(ReturnRequest::getOrderId,
						request -> new ReturnViews.Open(request.getType(), request.getStatus())));
	}

	@Transactional(readOnly = true)
	public long openOrderCount() {
		return requests.countOrdersWithStatusIn(ReturnStatus.OPEN);
	}

	/** 처리 중인 신청이 있는 주문. q 는 주문번호의 일부(빈 문자열이면 전부) */
	@Transactional(readOnly = true)
	public Page<Order> ordersWithOpenReturn(String q, Pageable pageable) {
		return requests.findOrdersWithStatusIn(ReturnStatus.OPEN, q, pageable);
	}

	/** 회수 접수: 접수됨 → 회수 진행 중 (PAY-12) */
	@Transactional
	public void collect(Order order, long returnId) {
		ReturnRequest request = find(order, returnId);
		if (request.getStatus() != ReturnStatus.REQUESTED) {
			throw invalidChange("접수된 신청만 회수 접수할 수 있습니다.");
		}
		if (requests.collect(request.getId(), ReturnStatus.REQUESTED, ReturnStatus.COLLECTING,
				OffsetDateTime.now()) == 0) {
			throw statusChanged();
		}
	}

	/** 완료: 반품은 토스에서 환불한 뒤, 교환은 새 상품을 보낸 뒤 누릅니다. 서버는 토스에 환불을 요청하지 않습니다. (PAY-12) */
	@Transactional
	public void complete(Order order, long returnId, Integer refundAmountValue) {
		ReturnRequest request = find(order, returnId);
		if (!ReturnStatus.OPEN.contains(request.getStatus())) {
			throw invalidChange("처리 중인 신청만 완료할 수 있습니다.");
		}
		Integer refundAmount = null;
		if (request.getType() == ReturnType.RETURN) {
			int refunded = requests.findByOrderIdOrderByIdAsc(order.getId()).stream()
					.filter(found -> found.getStatus() == ReturnStatus.COMPLETED && found.getRefundAmount() != null)
					.mapToInt(ReturnRequest::getRefundAmount).sum();
			int max = Math.max(0, order.getTotalAmount() - refunded);
			if (refundAmountValue == null || refundAmountValue < 0 || refundAmountValue > max) {
				throw invalid("환불 금액을 0원부터 %,d원 사이로 입력해 주세요.".formatted(max));
			}
			refundAmount = refundAmountValue;
		}
		if (requests.complete(request.getId(), request.getStatus(), ReturnStatus.COMPLETED, refundAmount,
				OffsetDateTime.now()) == 0) {
			throw statusChanged();
		}
	}

	/** 거절. 사유는 고객 화면에 보입니다. (PAY-12) */
	@Transactional
	public void reject(Order order, long returnId, String reasonValue) {
		ReturnRequest request = find(order, returnId);
		String reason = reasonValue == null ? "" : reasonValue.strip();
		if (reason.isEmpty() || reason.length() > MAX_REJECT_REASON_LENGTH) {
			throw invalid("거절 사유를 200자 안에서 입력해 주세요.");
		}
		if (!ReturnStatus.OPEN.contains(request.getStatus())) {
			throw invalidChange("처리 중인 신청만 거절할 수 있습니다.");
		}
		if (requests.reject(request.getId(), request.getStatus(), ReturnStatus.REJECTED, reason,
				OffsetDateTime.now()) == 0) {
			throw statusChanged();
		}
	}

	private ReturnRequest find(Order order, long returnId) {
		return requests.findById(returnId).filter(request -> request.getOrderId().equals(order.getId()))
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RETURN_NOT_FOUND", "반품·교환 신청을 찾을 수 없습니다."));
	}

	/** 주문 상품 번호 → 더 신청할 수 있는 수량. 거절된 신청의 수량은 다시 신청할 수 있습니다. 발송 완료가 아니면 모두 0 */
	private Map<Long, Integer> returnable(Order order, List<OrderItem> orderItems, List<ReturnRequest> found) {
		Map<Long, Integer> left = new LinkedHashMap<>();
		boolean shipped = order.getStatus() == OrderStatus.SHIPPED;
		orderItems.forEach(item -> left.put(item.getId(), shipped ? item.getQuantity() : 0));
		if (!shipped) {
			return left;
		}
		Set<Long> counted = found.stream().filter(request -> request.getStatus() != ReturnStatus.REJECTED)
				.map(ReturnRequest::getId).collect(Collectors.toSet());
		if (!counted.isEmpty()) {
			requestItems.findByReturnRequestIdInOrderByIdAsc(counted).forEach(item -> left
					.computeIfPresent(item.getOrderItemId(), (id, quantity) -> Math.max(0, quantity - item.getQuantity())));
		}
		return left;
	}

	private Map<Long, List<ReturnViews.Item>> items(List<ReturnRequest> found, List<OrderItem> orderItems) {
		if (found.isEmpty()) {
			return Map.of();
		}
		Map<Long, OrderItem> byId = orderItems.stream().collect(Collectors.toMap(OrderItem::getId, Function.identity()));
		Map<Long, List<ReturnViews.Item>> result = new HashMap<>();
		requestItems.findByReturnRequestIdInOrderByIdAsc(found.stream().map(ReturnRequest::getId).toList())
				.forEach(item -> {
					OrderItem orderItem = byId.get(item.getOrderItemId());
					result.computeIfAbsent(item.getReturnRequestId(), id -> new ArrayList<>())
							.add(new ReturnViews.Item(item.getOrderItemId(),
									orderItem == null ? null : orderItem.getProductName(),
									orderItem == null ? null : orderItem.getOptionName(), item.getQuantity()));
				});
		return result;
	}

	private Map<Long, List<String>> photoKeys(List<ReturnRequest> found) {
		if (found.isEmpty()) {
			return Map.of();
		}
		Map<Long, List<String>> result = new HashMap<>();
		photos.findByReturnRequestIdInOrderByDisplayOrderAsc(found.stream().map(ReturnRequest::getId).toList())
				.forEach(photo -> result.computeIfAbsent(photo.getReturnRequestId(), id -> new ArrayList<>())
						.add(photo.getPhotoKey()));
		return result;
	}

	/** 기타와 교환(바꿀 옵션을 적음)은 설명이 필수입니다. 그 밖에는 비워도 됩니다. */
	private static String detail(ReturnType type, ReturnReason reason, String value) {
		String detail = value == null ? "" : value.strip();
		if (detail.length() > MAX_DETAIL_LENGTH) {
			throw invalid("설명은 500자까지 쓸 수 있습니다.");
		}
		if (detail.isEmpty()) {
			if (reason == ReturnReason.OTHER) {
				throw invalid("기타 사유를 설명에 적어 주세요.");
			}
			if (type == ReturnType.EXCHANGE) {
				throw invalid("어떤 옵션으로 바꿀지 설명에 적어 주세요.");
			}
			return null;
		}
		return detail;
	}

	private static List<String> checkedPhotoKeys(List<String> value) {
		List<String> keys = value == null ? List.of() : value;
		if (keys.size() > MAX_PHOTOS) {
			throw invalid("사진은 3장까지 붙일 수 있습니다.");
		}
		if (keys.stream().anyMatch(key -> !ReturnPhotoStore.isValidKey(key)) || new HashSet<>(keys).size() != keys.size()) {
			throw invalid("사진을 다시 올려 주세요.");
		}
		return keys;
	}

	/** 주문 상품 번호 → 수량. 비었거나, 같은 상품이 두 번 오거나, 수량이 1보다 작으면 오류 */
	private static Map<Long, Integer> wantedItems(List<ItemRequest> value) {
		if (value == null || value.isEmpty()) {
			throw invalid("돌려보낼 상품을 골라 주세요.");
		}
		Map<Long, Integer> wanted = new LinkedHashMap<>();
		for (ItemRequest item : value) {
			if (item == null || item.orderItemId() == null || item.quantity() == null || item.quantity() < 1
					|| wanted.putIfAbsent(item.orderItemId(), item.quantity()) != null) {
				throw invalid("돌려보낼 상품과 수량을 다시 확인해 주세요.");
			}
		}
		return wanted;
	}

	private static void requireShipped(Order order) {
		if (order.getStatus() != OrderStatus.SHIPPED) {
			throw new ApiException(HttpStatus.CONFLICT, "ORDER_NOT_RETURNABLE",
					"발송 완료된 주문만 반품·교환을 신청할 수 있습니다.");
		}
	}

	private static <E extends Enum<E>> E parse(Class<E> type, String value, String message) {
		try {
			return Enum.valueOf(type, value == null ? "" : value);
		}
		catch (IllegalArgumentException e) {
			throw invalid(message);
		}
	}

	private static OffsetDateTime seoul(OffsetDateTime time) {
		return time == null ? null : time.atZoneSameInstant(ZONE).toOffsetDateTime();
	}

	private static ApiException invalid(String message) {
		return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
	}

	private static ApiException inProgress() {
		return new ApiException(HttpStatus.CONFLICT, "RETURN_IN_PROGRESS",
				"처리 중인 반품·교환 신청이 있습니다. 처리가 끝난 뒤에 다시 신청해 주세요.");
	}

	private static ApiException invalidChange(String message) {
		return new ApiException(HttpStatus.CONFLICT, "INVALID_STATUS_CHANGE", message);
	}

	private static ApiException statusChanged() {
		return new ApiException(HttpStatus.CONFLICT, "ORDER_STATUS_CHANGED",
				"다른 곳에서 신청 상태가 바뀌었습니다. 새로고침해서 다시 확인해 주세요.");
	}
}
