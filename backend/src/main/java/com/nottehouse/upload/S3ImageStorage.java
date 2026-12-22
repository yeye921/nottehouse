package com.nottehouse.upload;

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
 * 서버용. 사진을 S3 버킷의 폴더(uploads/, returns/) 아래에 저장합니다.
 * 버킷을 외부에 공개하지 않고, 화면에는 ImageController 가 읽어서 내려줍니다.
 */
class S3ImageStorage implements ImageStorage {

	private final S3Client client;
	private final String bucket;

	S3ImageStorage(String endpoint, String region, String bucket, String accessKey, String secretKey) {
		this.bucket = bucket;
		// S3 호환 저장소(Ceph RGW, MinIO 등)는 주소 방식(path-style)만 되거나 SDK 가 기본으로 붙이는 새 체크섬을 받지 못할 수 있습니다. AWS S3 에서도 그대로 동작합니다.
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
	public String put(String folder, byte[] bytes, ImageType type) {
		String key = ImageStorage.newKey(type);
		client.putObject(put -> put.bucket(bucket).key(folder + "/" + key).contentType(type.contentType),
				RequestBody.fromBytes(bytes));
		return key;
	}

	@Override
	public Optional<byte[]> get(String folder, String key) {
		try {
			return Optional.of(client.getObjectAsBytes(get -> get.bucket(bucket).key(folder + "/" + key)).asByteArray());
		}
		catch (NoSuchKeyException e) {
			return Optional.empty();
		}
	}
}
