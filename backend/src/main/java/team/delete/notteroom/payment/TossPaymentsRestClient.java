package team.delete.notteroom.payment;

import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * 토스페이먼츠 서버 API를 실제로 부릅니다. 시크릿 키는 환경 변수 TOSS_SECRET_KEY 로만 받습니다.
 */
@Component
public class TossPaymentsRestClient implements TossPaymentsClient {

	private static final Logger log = LoggerFactory.getLogger(TossPaymentsRestClient.class);

	private final RestClient http;
	private final ObjectMapper json;

	public TossPaymentsRestClient(@Value("${notteroom.toss.base-url}") String baseUrl,
			@Value("${notteroom.toss.secret-key}") String secretKey,
			@Value("${notteroom.toss.connect-timeout}") Duration connectTimeout,
			@Value("${notteroom.toss.read-timeout}") Duration readTimeout, ObjectMapper json) {
		JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
				HttpClient.newBuilder().connectTimeout(connectTimeout).build());
		factory.setReadTimeout(readTimeout);
		// 토스 규칙: 시크릿 키 뒤에 콜론을 붙여 base64 로 인코딩합니다. 비밀번호 자리는 비웁니다.
		String credentials = Base64.getEncoder()
				.encodeToString((secretKey + ":").getBytes(StandardCharsets.UTF_8));
		this.http = RestClient.builder()
				.baseUrl(baseUrl)
				.requestFactory(factory)
				.defaultHeader(HttpHeaders.AUTHORIZATION, "Basic " + credentials)
				.build();
		this.json = json;
	}

	@Override
	public Result confirm(String paymentKey, String orderId, int amount, String idempotencyKey) {
		try {
			return http.post()
					.uri("/v1/payments/confirm")
					.contentType(MediaType.APPLICATION_JSON)
					.header("Idempotency-Key", idempotencyKey)
					.body(Map.of("paymentKey", paymentKey, "orderId", orderId, "amount", amount))
					.exchange((request, response) -> toResult(response.getStatusCode().value(),
							new String(response.getBody().readAllBytes(), StandardCharsets.UTF_8)));
		}
		catch (RuntimeException e) {
			// 연결 실패나 시간 초과. 토스가 요청을 받았는지 알 수 없습니다.
			log.warn("토스 결제 승인 응답을 받지 못했습니다. orderId={}", orderId, e);
			return new Unknown(e.getClass().getSimpleName());
		}
	}

	@Override
	public Result lookup(String paymentKey) {
		try {
			return http.get()
					.uri("/v1/payments/{paymentKey}", paymentKey)
					.exchange((request, response) -> toResult(response.getStatusCode().value(),
							new String(response.getBody().readAllBytes(), StandardCharsets.UTF_8)));
		}
		catch (RuntimeException e) {
			log.warn("토스 결제 조회 응답을 받지 못했습니다.", e);
			return new Unknown(e.getClass().getSimpleName());
		}
	}

	private Result toResult(int httpStatus, String body) {
		// 토스 쪽 오류(5xx)와 요청 제한(429)은 승인 여부를 알 수 없는 경우로 봅니다.
		if (httpStatus >= 500 || httpStatus == 429) {
			log.warn("토스가 오류로 응답했습니다. status={} body={}", httpStatus, body);
			return new Unknown("HTTP " + httpStatus);
		}
		JsonNode node;
		try {
			node = json.readTree(body);
		}
		catch (RuntimeException e) {
			log.warn("토스 응답을 읽지 못했습니다. status={}", httpStatus, e);
			return new Unknown("unreadable body");
		}
		if (httpStatus >= 200 && httpStatus < 300) {
			JsonNode approvedAt = node.path("approvedAt");
			return new Success(new TossPayment(node.path("status").asString(""),
					node.path("method").isNull() ? null : node.path("method").asString(null),
					node.path("totalAmount").asInt(0),
					approvedAt.isString() ? OffsetDateTime.parse(approvedAt.asString()) : null), body);
		}
		return new Rejected(httpStatus, node.path("code").asString(""), node.path("message").asString(""), body);
	}
}
