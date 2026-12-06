package team.delete.notteroom.upload;

import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * 관리자가 올린 사진의 저장소. PC 개발은 폴더(LocalImageStorage), 서버는 S3(S3ImageStorage)입니다.
 * 저장한 사진은 /images/uploads/{연}/{월}/{파일} 경로로 화면에 나가고, ImageController 가 이 저장소에서 읽어 내려줍니다.
 */
public interface ImageStorage {

	String URL_PREFIX = "/images/uploads/";

	/** 저장소 안의 위치. 연/월/무작위 이름.확장자 */
	Pattern KEY = Pattern.compile("\\d{4}/\\d{2}/[0-9a-f-]{36}\\.(jpg|png|webp)");

	/** 저장할 곳이 설정되어 있는지 */
	boolean isAvailable();

	/** 저장하고 /images/uploads/... 경로를 돌려줍니다. */
	String store(byte[] bytes, ImageType type);

	/** key 는 KEY 형식이어야 합니다. 없으면 빈 값 */
	Optional<byte[]> load(String key);

	/** 겹치지 않는 새 위치를 만듭니다. */
	static String newKey(ImageType type) {
		YearMonth month = YearMonth.now(ZoneId.of("Asia/Seoul"));
		return "%04d/%02d/%s.%s".formatted(month.getYear(), month.getMonthValue(), UUID.randomUUID(), type.extension);
	}
}
