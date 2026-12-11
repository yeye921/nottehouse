package team.delete.notteroom.member;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import team.delete.notteroom.support.TestOrders;
import team.delete.notteroom.support.TestProducts;
import tools.jackson.databind.ObjectMapper;

/** 회원 탈퇴 (M-13) */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MemberWithdrawApiTest {

	private static final String PASSWORD = "correct-horse-battery";

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	ObjectMapper json;

	@BeforeEach
	void setUp() {
		TestProducts.clear(jdbc);
		jdbc.update("delete from member");
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", true, 1);
		TestProducts.option(jdbc, 11, 1, "HMX V0-T", 0, false, 1);
	}

	private ResultActions signup(String loginId) throws Exception {
		return mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content("""
				{"loginId":"%s","password":"%s","name":"김예원","phone":"01099990000","email":"%s@example.com",
				 "agreements":{"terms":true,"privacy":true,"age14":true}}
				""".formatted(loginId, PASSWORD, loginId)));
	}

	private MockHttpSession signedUp(String loginId) throws Exception {
		return (MockHttpSession) signup(loginId).andExpect(status().isCreated()).andReturn().getRequest()
				.getSession(false);
	}

	private MockHttpSession login(String loginId) throws Exception {
		return (MockHttpSession) mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
				.content("{\"loginId\":\"%s\",\"password\":\"%s\"}".formatted(loginId, PASSWORD)))
				.andExpect(status().isOk()).andReturn().getRequest().getSession(false);
	}

	private ResultActions withdraw(MockHttpSession session, String body) throws Exception {
		var request = delete("/api/members/me").session(session);
		return mvc.perform(body == null ? request : request.contentType(MediaType.APPLICATION_JSON).content(body));
	}

	private ResultActions withdrawWithPassword(MockHttpSession session, String password) throws Exception {
		return withdraw(session, "{\"password\":\"%s\"}".formatted(password));
	}

	private Map<String, Object> row(long id) {
		return jdbc.queryForMap("select * from member where id = ?", id);
	}

	private long idOf(String loginId) {
		return jdbc.queryForObject("select id from member where login_id = ?", Long.class, loginId);
	}

	@Test
	void 비밀번호가_맞으면_탈퇴하고_개인정보를_비운다() throws Exception {
		MockHttpSession session = signedUp("yewon97");
		long id = idOf("yewon97");

		withdrawWithPassword(session, PASSWORD).andExpect(status().isNoContent());

		Map<String, Object> member = row(id);
		assertThat(member.get("withdrawn_at")).isNotNull();
		for (String column : new String[] { "login_id", "password_hash", "name", "phone", "email",
				"provider_user_id" }) {
			assertThat(member.get(column)).as(column).isNull();
		}
		// 탈퇴와 함께 로그인이 풀리고, 다시 로그인할 수 없습니다.
		mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isUnauthorized());
		mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
				.content("{\"loginId\":\"yewon97\",\"password\":\"%s\"}".formatted(PASSWORD)))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_FAILED"));
	}

	@Test
	void 탈퇴한_뒤_같은_아이디와_이메일로_다시_가입하면_새_회원이다() throws Exception {
		MockHttpSession session = signedUp("yewon97");
		long oldId = idOf("yewon97");
		withdrawWithPassword(session, PASSWORD).andExpect(status().isNoContent());

		mvc.perform(get("/api/auth/check-id").param("loginId", "yewon97"))
				.andExpect(jsonPath("$.available").value(true));
		signedUp("yewon97");
		assertThat(idOf("yewon97")).isNotEqualTo(oldId);
	}

	@Test
	void 비밀번호가_없거나_틀리면_탈퇴하지_않는다() throws Exception {
		MockHttpSession session = signedUp("yewon97");

		withdraw(session, null)
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("PASSWORD_REQUIRED"));
		withdrawWithPassword(session, "wrong-password")
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("PASSWORD_MISMATCH"));

		assertThat(row(idOf("yewon97")).get("withdrawn_at")).isNull();
		mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk());
	}

	@Test
	void 비밀번호를_다섯_번_틀리면_잠긴다() throws Exception {
		MockHttpSession session = signedUp("yewon97");
		for (int i = 0; i < MemberAuthService.MAX_FAILURES - 1; i++) {
			withdrawWithPassword(session, "wrong-password").andExpect(status().isUnauthorized());
		}
		withdrawWithPassword(session, "wrong-password").andExpect(status().isTooManyRequests())
				.andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
		// 잠긴 동안에는 맞는 비밀번호도 받지 않습니다.
		withdrawWithPassword(session, PASSWORD).andExpect(status().isTooManyRequests());
		assertThat(row(idOf("yewon97")).get("withdrawn_at")).isNull();
	}

	@Test
	void 로그인하지_않으면_401이다() throws Exception {
		mvc.perform(delete("/api/members/me").contentType(MediaType.APPLICATION_JSON)
				.content("{\"password\":\"%s\"}".formatted(PASSWORD)))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));
	}

	@Test
	void 소셜_회원은_비밀번호_없이_탈퇴하고_같은_소셜_계정으로_다시_가입할_수_있다() throws Exception {
		MockHttpSession session = signedUp("social97");
		long id = idOf("social97");
		// 세션은 회원 번호만 담으므로, 같은 회원을 카카오 회원으로 바꿔 씁니다.
		jdbc.update("""
				update member set provider = 'KAKAO', provider_user_id = 'kakao-1', login_id = null,
				 password_hash = null, email = null, phone = null where id = ?""", id);

		withdraw(session, null).andExpect(status().isNoContent());

		Map<String, Object> member = row(id);
		assertThat(member.get("withdrawn_at")).isNotNull();
		assertThat(member.get("provider_user_id")).isNull();
		assertThat(member.get("provider")).isEqualTo("KAKAO");
		// 같은 카카오 고유번호로 다시 저장할 수 있습니다(고유 제약에 걸리지 않음).
		jdbc.update("""
				insert into member (provider, provider_user_id, agreed_at) values ('KAKAO', 'kakao-1', now())""");
	}

	@Test
	void 다른_기기에_남은_로그인도_탈퇴하면_쓸_수_없다() throws Exception {
		MockHttpSession phone = signedUp("yewon97");
		MockHttpSession pc = login("yewon97");
		mvc.perform(get("/api/orders").session(pc)).andExpect(status().isOk());

		withdrawWithPassword(phone, PASSWORD).andExpect(status().isNoContent());

		mvc.perform(get("/api/orders").session(pc))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));
		mvc.perform(get("/api/auth/me").session(pc)).andExpect(status().isUnauthorized());
	}

	@Test
	void 탈퇴해도_주문은_남고_주문번호와_휴대폰으로_조회할_수_있다() throws Exception {
		MockHttpSession session = signedUp("yewon97");
		long id = idOf("yewon97");
		String body = mvc.perform(post("/api/orders").session(session).contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body("withdraw-1", "{\"productId\":1,\"optionId\":11,\"quantity\":1}")))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		String orderNumber = json.readTree(body).path("orderNumber").asString();
		jdbc.update("update orders set status = 'PAID' where order_number = ?", orderNumber);

		withdrawWithPassword(session, PASSWORD).andExpect(status().isNoContent());

		assertThat(jdbc.queryForObject("select member_id from orders where order_number = ?", Long.class,
				orderNumber)).isEqualTo(id);
		mvc.perform(post("/api/orders/lookup").contentType(MediaType.APPLICATION_JSON)
				.content("{\"orderNumber\":\"%s\",\"phone\":\"01012345678\"}".formatted(orderNumber)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("PAID"));
	}
}
