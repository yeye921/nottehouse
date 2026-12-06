package team.delete.notteroom.upload;

import java.net.URI;
import java.util.Optional;

import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.checksums.RequestChecksumCalculation;
import software.amazon.awssdk.core.checksums.ResponseChecksumValidation;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;

/**
 * 서버용. 사진을 사내 S3(Ceph RGW) 버킷의 uploads/ 아래에 저장합니다.
 * 버킷을 외부에 공개하지 않고, 화면에는 ImageController 가 읽어서 내려줍니다.
 */
class S3ImageStorage implements ImageStorage {

	private static final String KEY_PREFIX = "uploads/";

	private final S3Client client;
	private final String bucket;

	S3ImageStorage(String endpoint, String region, String bucket, String accessKey, String secretKey) {
		this.bucket = bucket;
		// 사내 Ceph RGW 는 주소 방식(path-style)만 되고, SDK 가 기본으로 붙이는 새 체크섬을 받지 못할 수 있습니다. (celebora 와 같은 설정)
		this.client = S3Client.builder()
				.endpointOverride(URI.create(endpoint))
				.region(Region.of(region))
				.credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(accessKey, secretKey)))
				.forcePathStyle(true)
				.requestChecksumCalculation(RequestChecksumCalculation.WHEN_REQUIRED)
				.responseChecksumValidation(ResponseChecksumValidation.WHEN_REQUIRED)
				.httpClientBuilder(UrlConnectionHttpClient.builder())
				.build();
	}

	@Override
	public boolean isAvailable() {
		return true;
	}

	@Override
	public String store(byte[] bytes, ImageType type) {
		String key = ImageStorage.newKey(type);
		client.putObject(put -> put.bucket(bucket).key(KEY_PREFIX + key).contentType(type.contentType),
				RequestBody.fromBytes(bytes));
		return URL_PREFIX + key;
	}

	@Override
	public Optional<byte[]> load(String key) {
		try {
			return Optional.of(client.getObjectAsBytes(get -> get.bucket(bucket).key(KEY_PREFIX + key)).asByteArray());
		}
		catch (NoSuchKeyException e) {
			return Optional.empty();
		}
	}
}
