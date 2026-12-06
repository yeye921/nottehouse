package team.delete.notteroom.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;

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

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminAuthApiTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	PasswordEncoder encoder;

	@BeforeEach
	void setUp() {
		AdminSession.createAdmin(jdbc, encoder);
	}

	private ResultActions login(String password) throws Exception {
		String token = AdminSession.fetchCsrfToken(mvc);
		return mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON)
				.cookie(new Cookie("XSRF-TOKEN", token)).header("X-XSRF-TOKEN", token)
				.content("{\"username\":\"admin\",\"password\":\"%s\"}".formatted(password)));
	}

	@Test
	void 로그인하지_않으면_관리자_API는_401이다() throws Exception {
		mvc.perform(get("/api/admin/me"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));
		mvc.perform(get("/api/admin/products"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));
	}

	@Test
	void 고객_API는_로그인_없이_그대로_열려_있다() throws Exception {
		mvc.perform(get("/api/settings/shipping")).andExpect(status().isOk());
	}

	@Test
	void 로그인하면_세션으로_관리자_API를_부를_수_있다() throws Exception {
		AdminSession admin = AdminSession.login(mvc);

		mvc.perform(get("/api/admin/me").session(admin.session()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.username").value("admin"));
	}

	@Test
	void 로그인하면_세션을_새로_만든다() throws Exception {
		MockHttpSession before = new MockHttpSession();
		String token = AdminSession.fetchCsrfToken(mvc);
		MockHttpSession after = (MockHttpSession) mvc.perform(post("/api/admin/login").session(before)
				.contentType(MediaType.APPLICATION_JSON).cookie(new Cookie("XSRF-TOKEN", token))
				.header("X-XSRF-TOKEN", token)
				.content("{\"username\":\"admin\",\"password\":\"" + AdminSession.PASSWORD + "\"}"))
				.andExpect(status().isOk()).andReturn().getRequest().getSession(false);

		assertThat(before.isInvalid()).isTrue();
		assertThat(after.getId()).isNotEqualTo(before.getId());
	}

	@Test
	void CSRF_토큰이_없으면_403이다() throws Exception {
		mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON)
				.content("{\"username\":\"admin\",\"password\":\"" + AdminSession.PASSWORD + "\"}"))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.code").value("CSRF_INVALID"));

		AdminSession admin = AdminSession.login(mvc);
		mvc.perform(post("/api/admin/products").session(admin.session()).contentType(MediaType.APPLICATION_JSON)
				.content("{}"))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.code").value("CSRF_INVALID"));
	}

	@Test
	void 관리자_API는_응답마다_CSRF_토큰_쿠키를_내려준다() throws Exception {
		Cookie cookie = mvc.perform(get("/api/admin/me")).andReturn().getResponse().getCookie("XSRF-TOKEN");
		assertThat(cookie).isNotNull();
		assertThat(cookie.isHttpOnly()).isFalse();
	}

	@Test
	void 비밀번호가_틀리거나_아이디가_없으면_같은_답을_준다() throws Exception {
		login("wrong-password").andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_FAILED"));

		String token = AdminSession.fetchCsrfToken(mvc);
		mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON)
				.cookie(new Cookie("XSRF-TOKEN", token)).header("X-XSRF-TOKEN", token)
				.content("{\"username\":\"nobody\",\"password\":\"x\"}"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_FAILED"));
	}

	@Test
	void 다섯_번_틀리면_잠기고_맞는_비밀번호도_받지_않는다() throws Exception {
		for (int i = 0; i < 4; i++) {
			login("wrong-password").andExpect(status().isUnauthorized());
		}
		login("wrong-password").andExpect(status().isTooManyRequests())
				.andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));

		login(AdminSession.PASSWORD).andExpect(status().isTooManyRequests())
				.andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
	}

	@Test
	void 잠금은_10분_뒤에_풀린다() throws Exception {
		for (int i = 0; i < 5; i++) {
			login("wrong-password");
		}
		Integer minutes = jdbc.queryForObject(
				"select round(extract(epoch from locked_until - now()) / 60)::int from admin_user", Integer.class);
		assertThat(minutes).isEqualTo(10);

		jdbc.update("update admin_user set locked_until = now() - interval '1 second'");
		login(AdminSession.PASSWORD).andExpect(status().isOk());
	}

	@Test
	void 로그인에_성공하면_실패_횟수를_되돌린다() throws Exception {
		for (int i = 0; i < 4; i++) {
			login("wrong-password");
		}
		login(AdminSession.PASSWORD).andExpect(status().isOk());

		// 다시 4번 틀려도 잠기지 않습니다.
		for (int i = 0; i < 4; i++) {
			login("wrong-password").andExpect(status().isUnauthorized());
		}
	}

	@Test
	void 로그아웃하면_세션이_끝난다() throws Exception {
		AdminSession admin = AdminSession.login(mvc);

		mvc.perform(admin.apply(post("/api/admin/logout"))).andExpect(status().isNoContent());
		mvc.perform(get("/api/admin/me").session(admin.session())).andExpect(status().isUnauthorized());
	}
}
