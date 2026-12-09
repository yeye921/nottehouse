package team.delete.notteroom.member.oauth;

import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import team.delete.notteroom.member.Member;

/**
 * 카카오·네이버 로그인 API를 실제로 부릅니다. 키는 환경 변수로만 받습니다.
 * 인가 코드 → 토큰 → 회원 정보 순서이며, 카카오와 네이버는 주소와 응답 모양만 다릅니다.
 */
@Component
public class SocialAuthRestClient implements SocialAuthClient {

	private final RestClient http;
	private final ObjectMapper json;
	private final Settings kakao;
	private final Settings naver;

	private record Settings(String clientId, String clientSecret, String authorizeUrl, String tokenUrl,
			String userUrl) {
		boolean configured() {
			return !clientId.isBlank() && !clientSecret.isBlank();
		}
	}

	public SocialAuthRestClient(@Value("${notteroom.oauth.kakao.client-id}") String kakaoClientId,
			@Value("${notteroom.oauth.kakao.client-secret}") String kakaoClientSecret,
			@Value("${notteroom.oauth.kakao.authorize-url}") String kakaoAuthorizeUrl,
			@Value("${notteroom.oauth.kakao.token-url}") String kakaoTokenUrl,
			@Value("${notteroom.oauth.kakao.user-url}") String kakaoUserUrl,
			@Value("${notteroom.oauth.naver.client-id}") String naverClientId,
			@Value("${notteroom.oauth.naver.client-secret}") String naverClientSecret,
			@Value("${notteroom.oauth.naver.authorize-url}") String naverAuthorizeUrl,
			@Value("${notteroom.oauth.naver.token-url}") String naverTokenUrl,
			@Value("${notteroom.oauth.naver.user-url}") String naverUserUrl,
			@Value("${notteroom.oauth.timeout}") Duration timeout, ObjectMapper json) {
		JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
				HttpClient.newBuilder().connectTimeout(timeout).build());
		factory.setReadTimeout(timeout);
		this.http = RestClient.builder().requestFactory(factory).build();
		this.json = json;
		this.kakao = new Settings(kakaoClientId, kakaoClientSecret, kakaoAuthorizeUrl, kakaoTokenUrl, kakaoUserUrl);
		this.naver = new Settings(naverClientId, naverClientSecret, naverAuthorizeUrl, naverTokenUrl, naverUserUrl);
	}

	private Settings settings(Member.Provider provider) {
		return switch (provider) {
			case KAKAO -> kakao;
			case NAVER -> naver;
			default -> throw new IllegalArgumentException("소셜 로그인이 아닙니다: " + provider);
		};
	}

	@Override
	public boolean isConfigured(Member.Provider provider) {
		return settings(provider).configured();
	}

	@Override
	public String authorizeUrl(Member.Provider provider, String state, String redirectUri) {
		Settings settings = settings(provider);
		return UriComponentsBuilder.fromUriString(settings.authorizeUrl())
				.queryParam("response_type", "code")
				.queryParam("client_id", settings.clientId())
				.queryParam("redirect_uri", redirectUri)
				.queryParam("state", state)
				.encode()
				.toUriString();
	}

	@Override
	public SocialUser fetchUser(Member.Provider provider, String code, String state, String redirectUri) {
		Settings settings = settings(provider);
		try {
			MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
			form.add("grant_type", "authorization_code");
			form.add("client_id", settings.clientId());
			form.add("client_secret", settings.clientSecret());
			form.add("code", code);
			form.add("redirect_uri", redirectUri);
			form.add("state", state);
			JsonNode token = call(http.post().uri(settings.tokenUrl())
					.contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form));
			String accessToken = token.path("access_token").asString("");
			if (accessToken.isEmpty()) {
				// 네이버는 실패해도 200으로 error 를 담아 줍니다.
				throw new SocialAuthException(provider + " 토큰을 받지 못했습니다: " + token.path("error").asString(""));
			}
			JsonNode user = call(http.get().uri(settings.userUrl())
					.header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken));
			return provider == Member.Provider.KAKAO ? kakaoUser(user) : naverUser(user);
		}
		catch (SocialAuthException e) {
			throw e;
		}
		catch (RuntimeException e) {
			throw new SocialAuthException(provider + " 응답을 받지 못했습니다.", e);
		}
	}

	private JsonNode call(RestClient.RequestHeadersSpec<?> request) {
		return request.exchange((req, response) -> {
			String body = new String(response.getBody().readAllBytes(), StandardCharsets.UTF_8);
			if (!response.getStatusCode().is2xxSuccessful()) {
				throw new SocialAuthException("응답 상태 " + response.getStatusCode().value());
			}
			return json.readTree(body);
		});
	}

	/** {"id":123,"kakao_account":{"profile":{"nickname":"..."}}} */
	static SocialUser kakaoUser(JsonNode user) {
		JsonNode id = user.path("id");
		if (id.isMissingNode() || id.isNull()) {
			throw new SocialAuthException("카카오 회원 번호가 없습니다.");
		}
		String nickname = user.path("kakao_account").path("profile").path("nickname").asString("");
		if (nickname.isEmpty()) {
			nickname = user.path("properties").path("nickname").asString("");
		}
		return new SocialUser(id.asString(), nickname.isEmpty() ? null : nickname);
	}

	/** {"resultcode":"00","response":{"id":"...","nickname":"..."}} */
	static SocialUser naverUser(JsonNode user) {
		String id = user.path("response").path("id").asString("");
		if (!"00".equals(user.path("resultcode").asString("")) || id.isEmpty()) {
			throw new SocialAuthException("네이버 회원 정보를 받지 못했습니다.");
		}
		String nickname = user.path("response").path("nickname").asString("");
		return new SocialUser(id, nickname.isEmpty() ? null : nickname);
	}
}
