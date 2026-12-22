package com.nottehouse.upload;

import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * nottehouse.uploads.storage 값으로 저장소를 고릅니다.
 * local(PC 개발), s3(서버), none(설정 전. 업로드가 503 으로 응답)
 */
@Configuration
class ImageStorageConfig {

	@Bean
	ImageStorage imageStorage(@Value("${nottehouse.uploads.storage:none}") String storage,
			@Value("${nottehouse.uploads.dir:}") String dir,
			@Value("${nottehouse.uploads.s3.endpoint:}") String endpoint,
			@Value("${nottehouse.uploads.s3.region:us-east-1}") String region,
			@Value("${nottehouse.uploads.s3.bucket:}") String bucket,
			@Value("${nottehouse.uploads.s3.access-key:}") String accessKey,
			@Value("${nottehouse.uploads.s3.secret-key:}") String secretKey) {
		return switch (storage) {
			case "local" -> new LocalImageStorage(require(dir, "nottehouse.uploads.dir"));
			case "s3" -> new S3ImageStorage(require(endpoint, "S3_ENDPOINT"), region, require(bucket, "S3_BUCKET"),
					require(accessKey, "S3_ACCESS_KEY"), require(secretKey, "S3_SECRET_KEY"));
			case "none" -> new UnavailableImageStorage();
			default -> throw new IllegalStateException("nottehouse.uploads.storage 는 local, s3, none 중 하나여야 합니다: " + storage);
		};
	}

	/** 설정이 빠졌으면 서버가 뜨지 않게 해서, 배포할 때 바로 알 수 있게 합니다. */
	private static String require(String value, String name) {
		if (value == null || value.isBlank()) {
			throw new IllegalStateException(name + " 값이 없어 사진 저장소를 만들 수 없습니다.");
		}
		return value;
	}

	static final class UnavailableImageStorage implements ImageStorage {

		@Override
		public boolean isAvailable() {
			return false;
		}

		@Override
		public String put(String folder, byte[] bytes, ImageType type) {
			throw new IllegalStateException("사진 저장소가 설정되지 않았습니다.");
		}

		@Override
		public Optional<byte[]> get(String folder, String key) {
			return Optional.empty();
		}
	}
}
