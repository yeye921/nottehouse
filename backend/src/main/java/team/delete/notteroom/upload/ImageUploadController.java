package team.delete.notteroom.upload;

import java.io.IOException;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import team.delete.notteroom.common.error.ApiException;

/** 사진 업로드 (A-03) */
@RestController
public class ImageUploadController {

	/** 장당 5MB 이하 (A-03) */
	static final long MAX_BYTES = 5L * 1024 * 1024;

	private final ImageStorage storage;

	public ImageUploadController(ImageStorage storage) {
		this.storage = storage;
	}

	public record UploadResponse(String path) {
	}

	@PostMapping(path = "/api/admin/uploads", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<UploadResponse> upload(@RequestParam("file") MultipartFile file) throws IOException {
		if (!storage.isAvailable()) {
			throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "UPLOAD_UNAVAILABLE",
					"사진 저장 위치가 아직 설정되지 않아 올릴 수 없습니다.");
		}
		if (file.getSize() > MAX_BYTES) {
			throw tooLarge();
		}
		byte[] bytes = file.getBytes();
		ImageType type = ImageType.detect(bytes);
		if (type == null) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_IMAGE", "JPG, PNG, WebP 사진만 올릴 수 있습니다.");
		}
		return ResponseEntity.status(HttpStatus.CREATED).body(new UploadResponse(storage.store(bytes, type)));
	}

	static ApiException tooLarge() {
		return new ApiException(HttpStatus.BAD_REQUEST, "FILE_TOO_LARGE", "사진은 한 장에 5MB까지 올릴 수 있습니다.");
	}
}
