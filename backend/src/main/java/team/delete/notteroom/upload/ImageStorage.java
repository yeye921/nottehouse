package team.delete.notteroom.upload;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 올린 사진을 폴더에 저장합니다. 저장한 파일은 WebConfig 가 /images/uploads/** 로 내려줍니다.
 * 운영 서버의 저장 위치는 아직 정하지 않았습니다(docs/api.md 미정 사항). 폴더가 설정되지 않으면 저장하지 않습니다.
 */
@Component
public class ImageStorage {

	public static final String URL_PREFIX = "/images/uploads/";
	private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

	private final Path root;

	public ImageStorage(@Value("${notteroom.uploads.dir:}") String dir) {
		this.root = dir.isBlank() ? null : Path.of(dir).toAbsolutePath().normalize();
	}

	public boolean isAvailable() {
		return root != null;
	}

	/** 저장하고 /images/uploads/... 경로를 돌려줍니다. 파일 이름은 겹치지 않게 새로 만듭니다. */
	String store(byte[] bytes, ImageType type) {
		YearMonth month = YearMonth.now(ZONE);
		String relative = "%04d/%02d/%s.%s".formatted(month.getYear(), month.getMonthValue(), UUID.randomUUID(),
				type.extension);
		Path target = root.resolve(relative);
		try {
			Files.createDirectories(target.getParent());
			Files.write(target, bytes);
		}
		catch (IOException e) {
			throw new UncheckedIOException(e);
		}
		return URL_PREFIX + relative;
	}
}
