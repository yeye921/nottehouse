package team.delete.notteroom.order;

/** docs/api.md "주문 생성"의 응답 */
public record CreateOrderResponse(String orderNumber, String orderName, int itemsAmount, int couponDiscount,
		int shippingFee, int totalAmount) {

	static CreateOrderResponse of(Order order) {
		return new CreateOrderResponse(order.getOrderNumber(), order.getOrderName(), order.getItemsAmount(),
				order.getCouponDiscount(), order.getShippingFee(), order.getTotalAmount());
	}
}
