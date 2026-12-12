package team.delete.notteroom.wishlist;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import team.delete.notteroom.common.error.ApiException;
import team.delete.notteroom.member.CurrentMember;
import team.delete.notteroom.product.ProductListResponse;

/** 찜하기 (M-14). 로그인한 회원 자신의 찜만 다룹니다. */
@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

	private final WishlistService service;

	public WishlistController(WishlistService service) {
		this.service = service;
	}

	@GetMapping
	public ProductListResponse list() {
		return service.list(memberId());
	}

	@PutMapping("/{productId}")
	public ResponseEntity<Void> add(@PathVariable long productId) {
		service.add(memberId(), productId);
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping("/{productId}")
	public ResponseEntity<Void> remove(@PathVariable long productId) {
		service.remove(memberId(), productId);
		return ResponseEntity.noContent().build();
	}

	private static long memberId() {
		return CurrentMember.id()
				.orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_REQUIRED", "로그인이 필요합니다."));
	}
}
