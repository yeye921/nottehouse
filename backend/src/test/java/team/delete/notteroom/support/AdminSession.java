package team.delete.notteroom.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import jakarta.servlet.http.Cookie;

import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;

/** 테스트에서 관리자 계정을 만들고, 화면과 같은 순서(CSRF 토큰 받기 → 로그인)로 로그인합니다. */
public final class AdminSession {

	public static final String USERNAME = "admin";
	public static final String PASSWORD = "correct-horse-battery";

	private final MockHttpSession session;
	private final String csrfToken;

	private AdminSession(MockHttpSession session, String csrfToken) {
		this.session = session;
		this.csrfToken = csrfToken;
	}

	public static void createAdmin(JdbcTemplate jdbc, PasswordEncoder encoder) {
		jdbc.update("delete from admin_user");
		jdbc.update("insert into admin_user (username, password_hash) values (?, ?)", USERNAME,
				encoder.encode(PASSWORD));
	}

	/** CSRF 토큰 쿠키를 받아 값을 돌려줍니다. */
	public static String fetchCsrfToken(MockMvc mvc) throws Exception {
		Cookie cookie = mvc.perform(get("/api/admin/csrf")).andReturn().getResponse().getCookie("XSRF-TOKEN");
		if (cookie == null) {
			throw new IllegalStateException("XSRF-TOKEN 쿠키가 없습니다.");
		}
		return cookie.getValue();
	}

	public static AdminSession login(MockMvc mvc) throws Exception {
		String token = fetchCsrfToken(mvc);
		MvcResult result = mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON)
				.cookie(new Cookie("XSRF-TOKEN", token)).header("X-XSRF-TOKEN", token)
				.content("{\"username\":\"%s\",\"password\":\"%s\"}".formatted(USERNAME, PASSWORD)))
				.andReturn();
		if (result.getResponse().getStatus() != 200) {
			throw new IllegalStateException("로그인 실패: " + result.getResponse().getContentAsString());
		}
		return new AdminSession((MockHttpSession) result.getRequest().getSession(false), token);
	}

	/** 로그인 세션과 CSRF 토큰을 요청에 붙입니다. */
	public <B extends AbstractMockHttpServletRequestBuilder<B>> B apply(B request) {
		return request.session(session).cookie(new Cookie("XSRF-TOKEN", csrfToken)).header("X-XSRF-TOKEN", csrfToken);
	}

	public MockHttpSession session() {
		return session;
	}
}
