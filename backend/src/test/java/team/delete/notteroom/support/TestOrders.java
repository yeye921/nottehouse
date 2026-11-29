package team.delete.notteroom.support;

/** 주문 생성 요청 본문을 만듭니다. */
public final class TestOrders {

	private TestOrders() {
	}

	/** items 에는 `{"productId":1,"optionId":11,"quantity":1}` 형태를 쉼표로 이어 넣습니다. */
	public static String body(String idempotencyKey, String items) {
		return """
				{
				  "idempotencyKey":"%s",
				  "items":[%s],
				  "orderer":{"name":"김예원","phone":"01012345678","email":"yewon@example.com"},
				  "shipping":{"recipientName":"김예원","recipientPhone":"01012345678","postalCode":"06236",
				              "address1":"서울 강남구 테헤란로 123","address2":"4층 401호","memo":"문 앞"},
				  "memberCouponId":null,
				  "agreements":{"orderConfirm":true,"guestPrivacy":true}
				}
				""".formatted(idempotencyKey, items);
	}
}
