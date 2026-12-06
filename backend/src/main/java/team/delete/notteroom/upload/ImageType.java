package team.delete.notteroom.upload;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * 받는 사진 형식. 파일 이름이나 브라우저가 보낸 형식은 바꿔 보낼 수 있어서, 파일 앞부분의 바이트로 판단합니다.
 * SVG는 그림 안에 실행 코드를 넣을 수 있어 받지 않습니다.
 */
enum ImageType {

	JPEG("jpg", "image/jpeg"), PNG("png", "image/png"), WEBP("webp", "image/webp");

	private static final byte[] JPEG_START = { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF };
	private static final byte[] PNG_START = { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n' };
	private static final byte[] RIFF = "RIFF".getBytes(StandardCharsets.US_ASCII);
	private static final byte[] WEBP_MARK = "WEBP".getBytes(StandardCharsets.US_ASCII);

	final String extension;
	final String contentType;

	ImageType(String extension, String contentType) {
		this.extension = extension;
		this.contentType = contentType;
	}

	/** 저장소에 둔 파일 이름의 확장자로 형식을 찾습니다. 이름은 저장할 때 우리가 붙인 것이라 믿어도 됩니다. */
	static ImageType fromExtension(String fileName) {
		String extension = fileName.substring(fileName.lastIndexOf('.') + 1);
		for (ImageType type : values()) {
			if (type.extension.equals(extension)) {
				return type;
			}
		}
		throw new IllegalArgumentException("알 수 없는 확장자: " + fileName);
	}

	/** 받는 형식이 아니면 null */
	static ImageType detect(byte[] bytes) {
		if (startsWith(bytes, 0, JPEG_START)) {
			return JPEG;
		}
		if (startsWith(bytes, 0, PNG_START)) {
			return PNG;
		}
		// WebP: "RIFF" + 크기 4바이트 + "WEBP"
		if (startsWith(bytes, 0, RIFF) && startsWith(bytes, 8, WEBP_MARK)) {
			return WEBP;
		}
		return null;
	}

	private static boolean startsWith(byte[] bytes, int offset, byte[] prefix) {
		return bytes.length >= offset + prefix.length
				&& Arrays.equals(bytes, offset, offset + prefix.length, prefix, 0, prefix.length);
	}
}
