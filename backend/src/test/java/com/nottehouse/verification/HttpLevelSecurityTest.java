package com.nottehouse.verification;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import com.nottehouse.support.TestProducts;

/**
 * 점검 4·5. 인증과 오류 응답을 실제 서버(내장 Tomcat, 임의 포트)에 HTTP 로 보내 확인합니다.
 * MockMvc 는 Tomcat 의 경로 처리·쿠키 헤더·오류 화면을 거치지 않아, 이 항목들은 실제 요청으로 봅니다.
 * 요청은 이 테스트가 띄운 로컬 서버(localhost)에만 보냅니다.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class HttpLevelSecurityTest {

	/** 오류 응답에 나오면 안 되는 내부 정보의 흔적 */
	private static final List<String> INTERNAL_MARKERS = List.of("Exception", "exception", "\tat ", "at com.",
			"at org.", "org.springframework", "com.nottehouse", "trace", "SQL", "postgres", "Hibernate", "jakarta.",
			"Tomcat", "Whitelabel");

	@LocalServerPort
	int port;

	@Autowired
	JdbcTemplate jdbc;

	private final HttpClient http = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build();

	@BeforeEach
	void setUp() {
		TestProducts.clear(jdbc);
		jdbc.update("delete from member");
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", false, 1);
		TestProducts.option(jdbc, 11, 1, "기본", 0, false, 1);
	}

	private HttpResponse<String> send(HttpRequest.Builder builder) throws Exception {
		return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
	}

	private HttpRequest.Builder at(String rawPath) {
		return HttpRequest.newBuilder(URI.create("http://localhost:" + port + rawPath));
	}

	private HttpRequest.Builder json(String path, String method, String body) {
		return at(path).header("Content-Type", "application/json")
				.method(method, HttpRequest.BodyPublishers.ofString(body));
	}

	private HttpResponse<String> signup(String loginId) throws Exception {
		return send(json("/api/auth/signup", "POST", """
				{"loginId":"%s","password":"correct-horse-battery","name":"김예원","phone":"01012345678",
				 "email":"%s@example.com","agreements":{"terms":true,"privacy":true,"age14":true}}
				""".formatted(loginId, loginId)));
	}

	private static Optional<String> sessionCookie(HttpResponse<?> response) {
		return response.headers().allValues("Set-Cookie").stream().filter(c -> c.startsWith("JSESSIONID=")).findFirst();
	}

	private static void assertNoInternals(HttpResponse<String> response, String label) {
		for (String marker : INTERNAL_MARKERS) {
			assertThat(response.body()).as("%s 응답 본문에 %s", label, marker).doesNotContain(marker);
		}
	}

	// ---- 점검 4. 인증 ----

	@Test
	void 로그인_세션_쿠키는_HttpOnly_SameSite_Lax_이고_로그인_때마다_새로_만든다() throws Exception {
		HttpResponse<String> joined = signup("cookie01");
		assertThat(joined.statusCode()).isEqualTo(201);
		String cookie = sessionCookie(joined).orElseThrow();
		assertThat(cookie).contains("HttpOnly").containsIgnoringCase("SameSite=Lax");
		String sessionId = cookie.substring("JSESSIONID=".length(), cookie.indexOf(';'));

		HttpResponse<String> login = send(json("/api/auth/login", "POST",
				"{\"loginId\":\"cookie01\",\"password\":\"correct-horse-battery\"}")
				.header("Cookie", "JSESSIONID=" + sessionId));
		assertThat(login.statusCode()).isEqualTo(200);
		String renewed = sessionCookie(login).orElseThrow();
		assertThat(renewed).doesNotContain("JSESSIONID=" + sessionId + ";");
	}

	@Test
	void 지어낸_세션_번호나_로그아웃한_세션으로는_로그인_상태가_되지_않는다() throws Exception {
		for (String forged : new String[] { "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "1", "../../", "' or 1=1 --" }) {
			HttpResponse<String> me = send(at("/api/auth/me").header("Cookie", "JSESSIONID=" + forged));
			assertThat(me.statusCode()).as(forged).isEqualTo(401);
		}

		String cookie = sessionCookie(signup("logout01")).orElseThrow();
		String sessionId = cookie.substring("JSESSIONID=".length(), cookie.indexOf(';'));
		assertThat(send(at("/api/auth/me").header("Cookie", "JSESSIONID=" + sessionId)).statusCode()).isEqualTo(200);
		send(json("/api/auth/logout", "POST", "").header("Cookie", "JSESSIONID=" + sessionId));
		assertThat(send(at("/api/auth/me").header("Cookie", "JSESSIONID=" + sessionId)).statusCode()).isEqualTo(401);
	}

	@Test
	void 비밀번호는_평문이_아니라_bcrypt_해시로_저장한다() throws Exception {
		signup("hash01");
		String stored = jdbc.queryForObject("select password_hash from member where login_id = 'hash01'", String.class);
		assertThat(stored).startsWith("{bcrypt}$2").doesNotContain("correct-horse-battery");
		assertThat(stored.length()).isGreaterThan(60);
	}

	@Test
	void 관리자_경로를_대소문자_슬래시_인코딩으로_바꿔도_로그인_없이_들어갈_수_없다() throws Exception {
		String[] variants = { "/api/admin/orders", "/api/admin/orders/", "/API/admin/orders", "/api/Admin/orders",
				"/api//admin/orders", "/api/./admin/orders", "/api/x/../admin/orders", "/api/admin;x=1/orders",
				"/api/admin/orders;jsessionid=abc", "/api/%61dmin/orders", "/api/admin%2Forders",
				"/api/admin/orders%2F", "/api/admin/./orders", "/api/admin/orders?x=1" };
		for (String path : variants) {
			HttpResponse<String> response = send(at(path));
			assertThat(response.statusCode()).as(path).isNotEqualTo(200).isBetween(400, 499);
			assertThat(response.body()).as(path).doesNotContain("\"orders\"");
		}
	}

	// ---- 점검 5. 오류 응답과 CORS ----

	@Test
	void 잘못된_요청의_오류_응답에_스택_트레이스나_내부_정보가_없다() throws Exception {
		List<HttpRequest.Builder> requests = List.of(
				json("/api/orders", "POST", "{not json"),
				json("/api/orders", "POST", "{\"items\":\"문자\"}"),
				json("/api/orders", "POST", "[]"),
				json("/api/payments/confirm", "POST", "{\"amount\":\"abc\"}"),
				json("/api/payments/confirm", "POST", "{\"paymentKey\":\"" + "k".repeat(5000) + "\"}"),
				at("/api/products/abc"),
				at("/api/products/99999999999999999999"),
				at("/api/no-such-path"),
				json("/api/products", "DELETE", ""),
				at("/api/orders/%00"),
				at("/api/products/%2e%2e/%2e%2e/etc/passwd"),
				at("/images/uploads/..%2F..%2Fbuild.gradle/a/b"),
				json("/api/orders/lookup", "POST", "{\"orderNumber\":\"' OR 1=1 --\",\"phone\":\"0\"}"),
				json("/api/orders", "POST", "{\"idempotencyKey\":\"" + "x".repeat(200) + "\"}"));
		for (HttpRequest.Builder builder : requests) {
			HttpRequest request = builder.build();
			HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
			String label = request.method() + " " + request.uri().getRawPath();
			assertThat(response.statusCode()).as(label).isBetween(400, 499);
			assertNoInternals(response, label);
		}
	}

	@Test
	void 다른_사이트_주소에서_온_요청에_CORS_허용_헤더를_주지_않는다() throws Exception {
		HttpResponse<String> simple = send(at("/api/products").header("Origin", "https://evil.example"));
		assertThat(simple.headers().firstValue("Access-Control-Allow-Origin")).isEmpty();
		assertThat(simple.headers().firstValue("Access-Control-Allow-Credentials")).isEmpty();

		HttpResponse<String> preflight = send(at("/api/orders").header("Origin", "https://evil.example")
				.header("Access-Control-Request-Method", "POST")
				.header("Access-Control-Request-Headers", "content-type")
				.method("OPTIONS", HttpRequest.BodyPublishers.noBody()));
		assertThat(preflight.headers().firstValue("Access-Control-Allow-Origin")).isEmpty();
		assertThat(preflight.headers().firstValue("Access-Control-Allow-Credentials")).isEmpty();
	}
}
