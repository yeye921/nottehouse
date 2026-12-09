package team.delete.notteroom.upload;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

/**
 * 반품·교환 사진 (PAY-11). 손님 집 안이 찍힐 수 있어 /images/ 로 공개하지 않고, 관리자 API로만 내려줍니다.
 * 받는 형식과 크기는 상품 사진과 같습니다.
 */
@Component
public class ReturnPhotoStore {

	private final ImageStorage storage;

	public ReturnPhotoStore(ImageStorage storage) {
		this.storage = storage;
	}

	public record Photo(byte[] bytes, String contentType) {
	}

	/** 저장하고 위치(연/월/무작위 이름.확장자)를 돌려줍니다. 형식·크기가 맞지 않으면 오류 */
	public String store(MultipartFile file) {
		try {
			byte[] bytes = ImageUploadController.checkedBytes(storage, file);
			return storage.put(ImageStorage.RETURNS, bytes, ImageType.detect(bytes));
		}
		catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}

	public static boolean isValidKey(String key) {
		return key != null && ImageStorage.KEY.matcher(key).matches();
	}

	public Optional<Photo> load(String key) {
		if (!isValidKey(key)) {
			return Optional.empty();
		}
		return storage.get(ImageStorage.RETURNS, key)
				.map(bytes -> new Photo(bytes, ImageType.fromExtension(key).contentType));
	}
}
