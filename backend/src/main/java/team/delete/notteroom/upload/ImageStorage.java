package team.delete.notteroom.upload;

import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * 사진 저장소. PC 개발은 폴더(LocalImageStorage), 서버는 S3(S3ImageStorage)입니다.
 * 관리자가 올린 상품 사진(uploads)은 /images/uploads/{연}/{월}/{파일} 경로로 화면에 나가고, ImageController 가 이 저장소에서 읽어 내려줍니다.
 * 반품·교환 사진(returns)은 공개 주소 없이 관리자 API로만 내려줍니다. (ReturnPhotoStore)
 */
public interface ImageStorage {

	String URL_PREFIX = "/images/uploads/";
	/** 상품 사진을 두는 곳 */
	String UPLOADS = "uploads";
	/** 반품·교환 사진을 두는 곳 */
	String RETURNS = "returns";

	/** 저장소 안의 위치. 연/월/무작위 이름.확장자 */
	Pattern KEY = Pattern.compile("\\d{4}/\\d{2}/[0-9a-f-]{36}\\.(jpg|png|webp)");

	/** 저장할 곳이 설정되어 있는지 */
	boolean isAvailable();

	/** folder 안에 저장하고 KEY 형식의 위치를 돌려줍니다. */
	String put(String folder, byte[] bytes, ImageType type);

	/** key 는 KEY 형식이어야 합니다. 없으면 빈 값 */
	Optional<byte[]> get(String folder, String key);

	/** 상품 사진을 저장하고 /images/uploads/... 경로를 돌려줍니다. */
	default String store(byte[] bytes, ImageType type) {
		return URL_PREFIX + put(UPLOADS, bytes, type);
	}

	/** 상품 사진. key 는 KEY 형식이어야 합니다. 없으면 빈 값 */
	default Optional<byte[]> load(String key) {
		return get(UPLOADS, key);
	}

	/** 겹치지 않는 새 위치를 만듭니다. */
	static String newKey(ImageType type) {
		YearMonth month = YearMonth.now(ZoneId.of("Asia/Seoul"));
		return "%04d/%02d/%s.%s".formatted(month.getYear(), month.getMonthValue(), UUID.randomUUID(), type.extension);
	}
}
