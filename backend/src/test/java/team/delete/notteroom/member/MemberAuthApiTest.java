package team.delete.notteroom.member;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import team.delete.notteroom.support.AdminSession;
import team.delete.notteroom.support.TestProducts;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MemberAuthApiTest {

	private static final String PASSWORD = "correct-horse-battery";

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	PasswordEncoder encoder;

	@BeforeEach
	void setUp() {
		// 회원 주문이 회원을 가리키므로 주문부터 지웁니다.
		TestProducts.clear(jdbc);
		jdbc.update("delete from member");
	}

	private static String signupBody(String loginId, String email) {
		return """
				{"loginId":"%s","password":"%s","name":"김예원","phone":"01012345678","email":"%s",
				 "agreements":{"terms":true,"privacy":true,"age14":true}}
				""".formatted(loginId, PASSWORD, email);
	}

	private ResultActions signup(String body) throws Exception {
		return mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body));
	}

	private ResultActions login(String loginId, String password) throws Exception {
		return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
				.content("{\"loginId\":\"%s\",\"password\":\"%s\"}".formatted(loginId, password)));
	}

	@Test
	void 가입하면_바로_로그인되고_me로_확인할_수_있다() throws Exception {
		MockHttpSession session = (MockHttpSession) signup(signupBody("yewon97", "Yewon@Example.com"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.loginId").value("yewon97"))
				.andExpect(jsonPath("$.name").value("김예원"))
				.andReturn().getRequest().getSession(false);

		mvc.perform(get("/api/auth/me").session(session))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.loginId").value("yewon97"))
				.andExpect(jsonPath("$.phone").value("01012345678"))
				.andExpect(jsonPath("$.email").value("yewon@example.com"));

		// 이메일은 소문자로, 비밀번호는 해시로 저장합니다.
		String email = jdbc.queryForObject("select email from member where login_id = 'yewon97'", String.class);
		String hash = jdbc.queryForObject("select password_hash from member where login_id = 'yewon97'", String.class);
		assertThat(email).isEqualTo("yewon@example.com");
		assertThat(hash).isNotEqualTo(PASSWORD);
		assertThat(encoder.matches(PASSWORD, hash)).isTrue();
	}

	@Test
	void 아이디_규칙에_맞지_않거나_운영용_단어면_가입할_수_없다() throws Exception {
		for (String id : new String[] { "abc", "1abcd", "Yewon97", "yewon_97", "a234567890123456x", "admin",
				"myadmin1", "notteroom2", "root" }) {
			signup(signupBody(id, id + "@example.com"))
					.andExpect(status().isBadRequest())
					.andExpect(jsonPath("$.code").value("LOGIN_ID_INVALID"));
		}
	}

	@Test
	void 비밀번호_이름_휴대폰_이메일이_규칙에_맞지_않으면_400이다() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com").replace(PASSWORD, "short"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		signup(signupBody("yewon97", "yewon@example.com").replace("01012345678", "0212345678"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		signup(signupBody("yewon97", "not-an-email"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		signup(signupBody("yewon97", "yewon@example.com").replace("김예원", " "))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
	}

	@Test
	void 필수_동의가_빠지면_가입할_수_없다() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com").replace("\"age14\":true", "\"age14\":false"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("AGREEMENT_REQUIRED"));
		signup(signupBody("yewon97", "yewon@example.com").replaceAll(",\\s*\"agreements\":\\{[^}]*}", ""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("AGREEMENT_REQUIRED"));
	}

	@Test
	void 같은_아이디나_같은_이메일로는_다시_가입할_수_없다() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com")).andExpect(status().isCreated());

		signup(signupBody("yewon97", "other@example.com"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("LOGIN_ID_TAKEN"));
		signup(signupBody("other97", "YEWON@example.com"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("EMAIL_TAKEN"));
	}

	@Test
	void 아이디_중복_확인() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com")).andExpect(status().isCreated());

		mvc.perform(get("/api/auth/check-id").param("loginId", "yewon97"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.available").value(false));
		mvc.perform(get("/api/auth/check-id").param("loginId", "newbie1"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.available").value(true));
		mvc.perform(get("/api/auth/check-id").param("loginId", "admin"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.available").value(false));
		mvc.perform(get("/api/auth/check-id").param("loginId", "ab"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("LOGIN_ID_INVALID"));
	}

	@Test
	void 로그인하면_세션을_새로_만들고_로그아웃하면_풀린다() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com")).andExpect(status().isCreated());

		MockHttpSession before = new MockHttpSession();
		MockHttpSession after = (MockHttpSession) mvc.perform(post("/api/auth/login").session(before)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"loginId\":\"yewon97\",\"password\":\"%s\"}".formatted(PASSWORD)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.loginId").value("yewon97"))
				.andReturn().getRequest().getSession(false);
		assertThat(before.isInvalid()).isTrue();
		assertThat(after.getId()).isNotEqualTo(before.getId());

		mvc.perform(post("/api/auth/logout").session(after)).andExpect(status().isNoContent());
		assertThat(after.isInvalid()).isTrue();
		mvc.perform(post("/api/auth/logout")).andExpect(status().isNoContent());
	}

	@Test
	void 로그인하지_않았거나_관리자로만_로그인했으면_me는_401이다() throws Exception {
		mvc.perform(get("/api/auth/me"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));

		AdminSession.createAdmin(jdbc, encoder);
		AdminSession admin = AdminSession.login(mvc);
		mvc.perform(get("/api/auth/me").session(admin.session()))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));
	}

	@Test
	void 회원은_관리자_API를_부를_수_없다() throws Exception {
		MockHttpSession session = (MockHttpSession) signup(signupBody("yewon97", "yewon@example.com"))
				.andReturn().getRequest().getSession(false);

		mvc.perform(get("/api/admin/me").session(session)).andExpect(status().isForbidden());
	}

	@Test
	void 비밀번호가_틀리거나_아이디가_없으면_같은_답을_준다() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com")).andExpect(status().isCreated());

		login("yewon97", "wrong-password").andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_FAILED"));
		login("nobody1", PASSWORD).andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_FAILED"));
	}

	@Test
	void 다섯_번_틀리면_잠기고_10분_뒤에_풀린다() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com")).andExpect(status().isCreated());

		for (int i = 0; i < 4; i++) {
			login("yewon97", "wrong-password").andExpect(status().isUnauthorized());
		}
		login("yewon97", "wrong-password").andExpect(status().isTooManyRequests())
				.andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
		login("yewon97", PASSWORD).andExpect(status().isTooManyRequests())
				.andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));

		jdbc.update("update member set locked_until = now() - interval '1 second' where login_id = 'yewon97'");
		login("yewon97", PASSWORD).andExpect(status().isOk());
	}

	@Test
	void 탈퇴한_회원은_로그인할_수_없다() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com")).andExpect(status().isCreated());
		jdbc.update("update member set withdrawn_at = now() where login_id = 'yewon97'");

		login("yewon97", PASSWORD).andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_FAILED"));
	}

	private ResultActions findId(String name, String email) throws Exception {
		return mvc.perform(post("/api/auth/id/forgot").contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"%s\",\"email\":\"%s\"}".formatted(name, email)));
	}

	@Test
	void 이름과_이메일이_맞으면_가린_아이디를_준다() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com")).andExpect(status().isCreated());

		// 이메일은 대소문자를 가리지 않고, 이름은 앞뒤 공백을 뺍니다.
		findId(" 김예원 ", "YeWon@Example.com")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.maskedLoginId").value("ye****7"));
	}

	@Test
	void 이름이나_이메일이_다르면_404이다() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com")).andExpect(status().isCreated());

		findId("김예은", "yewon@example.com").andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("MEMBER_NOT_FOUND"))
				.andExpect(jsonPath("$.message").value("일치하는 회원 정보가 없습니다."));
		findId("김예원", "other@example.com").andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("MEMBER_NOT_FOUND"));
	}

	@Test
	void 탈퇴한_회원은_아이디를_찾을_수_없다() throws Exception {
		signup(signupBody("yewon97", "yewon@example.com")).andExpect(status().isCreated());
		jdbc.update("update member set withdrawn_at = now() where login_id = 'yewon97'");

		findId("김예원", "yewon@example.com").andExpect(status().isNotFound());
	}

	@Test
	void 아이디_찾기_칸이_비었거나_형식이_틀리면_400이다() throws Exception {
		findId("", "yewon@example.com").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		findId("김예원", "not-an-email").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		mvc.perform(post("/api/auth/id/forgot").contentType(MediaType.APPLICATION_JSON).content("{}"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void 아이디는_앞_2자와_마지막_1자만_보인다() {
		assertThat(MemberAuthService.maskLoginId("abcd")).isEqualTo("ab*d");
		assertThat(MemberAuthService.maskLoginId("yewon97")).isEqualTo("ye****7");
		assertThat(MemberAuthService.maskLoginId("abcdefghijklmnop")).isEqualTo("ab*************p");
	}
}
