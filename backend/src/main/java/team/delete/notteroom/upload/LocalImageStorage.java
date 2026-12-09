package team.delete.notteroom.upload;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.util.Optional;

/** PC 개발용. 상품 사진은 폴더(기본 backend/uploads) 바로 아래에, 그 밖의 사진은 그 안의 하위 폴더에 저장합니다. */
class LocalImageStorage implements ImageStorage {

	private final Path root;

	LocalImageStorage(String dir) {
		this.root = Path.of(dir).toAbsolutePath().normalize();
	}

	@Override
	public boolean isAvailable() {
		return true;
	}

	/** 상품 사진은 예전부터 폴더 바로 아래에 두었으므로 그대로 둡니다. */
	private Path folder(String folder) {
		return UPLOADS.equals(folder) ? root : root.resolve(folder);
	}

	@Override
	public String put(String folder, byte[] bytes, ImageType type) {
		String key = ImageStorage.newKey(type);
		Path target = folder(folder).resolve(key);
		try {
			Files.createDirectories(target.getParent());
			Files.write(target, bytes);
		}
		catch (IOException e) {
			throw new UncheckedIOException(e);
		}
		return key;
	}

	@Override
	public Optional<byte[]> get(String folder, String key) {
		Path target = folder(folder).resolve(key).normalize();
		// key 는 형식 검사를 거치지만, 폴더 밖을 가리키지 않는지 한 번 더 확인합니다.
		if (!target.startsWith(root)) {
			return Optional.empty();
		}
		try {
			return Optional.of(Files.readAllBytes(target));
		}
		catch (NoSuchFileException e) {
			return Optional.empty();
		}
		catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}
}
