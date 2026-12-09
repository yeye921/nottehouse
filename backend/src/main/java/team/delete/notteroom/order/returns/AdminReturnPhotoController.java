package team.delete.notteroom.order.returns;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import team.delete.notteroom.common.error.ApiException;
import team.delete.notteroom.upload.ReturnPhotoStore;

/** 반품·교환 사진 보기 (A-14). /api/admin/ 아래라 관리자 로그인이 필요합니다. */
@RestController
public class AdminReturnPhotoController {

	private final ReturnPhotoStore photoStore;

	public AdminReturnPhotoController(ReturnPhotoStore photoStore) {
		this.photoStore = photoStore;
	}

	@GetMapping("/api/admin/return-photos/{year}/{month}/{file}")
	public ResponseEntity<byte[]> photo(@PathVariable String year, @PathVariable String month,
			@PathVariable String file) {
		ReturnPhotoStore.Photo photo = photoStore.load(year + "/" + month + "/" + file)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "사진을 찾을 수 없습니다."));
		// 손님이 보낸 사진이라 공용 캐시나 브라우저에 남기지 않습니다.
		return ResponseEntity.ok().contentType(MediaType.parseMediaType(photo.contentType()))
				.cacheControl(CacheControl.noStore().cachePrivate()).body(photo.bytes());
	}
}
