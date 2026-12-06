package team.delete.notteroom.upload;

import java.time.Duration;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import team.delete.notteroom.common.error.ApiException;

/** 관리자가 올린 사진을 저장소에서 읽어 내려줍니다. (docs/api.md 이미지) */
@RestController
public class ImageController {

	private final ImageStorage storage;

	public ImageController(ImageStorage storage) {
		this.storage = storage;
	}

	@GetMapping("/images/uploads/{year}/{month}/{file}")
	public ResponseEntity<byte[]> image(@PathVariable String year, @PathVariable String month,
			@PathVariable String file) {
		String key = year + "/" + month + "/" + file;
		if (!ImageStorage.KEY.matcher(key).matches()) {
			throw notFound();
		}
		byte[] bytes = storage.load(key).orElseThrow(ImageController::notFound);
		// 파일 이름이 올릴 때마다 새로 만들어져 내용이 바뀌지 않으므로 오래 캐시해도 됩니다.
		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType(ImageType.fromExtension(file).contentType))
				.cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
				.body(bytes);
	}

	private static ApiException notFound() {
		return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "사진을 찾을 수 없습니다.");
	}
}
