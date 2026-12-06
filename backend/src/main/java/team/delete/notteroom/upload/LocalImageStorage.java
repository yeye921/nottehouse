package team.delete.notteroom.upload;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.util.Optional;

/** PC 개발용. 사진을 폴더(기본 backend/uploads)에 저장합니다. */
class LocalImageStorage implements ImageStorage {

	private final Path root;

	LocalImageStorage(String dir) {
		this.root = Path.of(dir).toAbsolutePath().normalize();
	}

	@Override
	public boolean isAvailable() {
		return true;
	}

	@Override
	public String store(byte[] bytes, ImageType type) {
		String key = ImageStorage.newKey(type);
		Path target = root.resolve(key);
		try {
			Files.createDirectories(target.getParent());
			Files.write(target, bytes);
		}
		catch (IOException e) {
			throw new UncheckedIOException(e);
		}
		return URL_PREFIX + key;
	}

	@Override
	public Optional<byte[]> load(String key) {
		Path target = root.resolve(key).normalize();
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
