package team.delete.notteroom.cart;

import java.util.List;

/** docs/api.md "장바구니 확인"의 요청. 값이 빠졌는지는 CartService가 검사합니다. */
public record CartCheckRequest(List<Item> items) {

	public record Item(Long productId, Long optionId, Integer quantity) {
	}
}
