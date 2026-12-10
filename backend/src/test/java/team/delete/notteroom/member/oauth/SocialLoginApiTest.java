package team.delete.notteroom.member.oauth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import team.delete.notteroom.support.FakeSocialAuthClient;
import team.delete.notteroom.support.TestProducts;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SocialLoginApiTest {

	private static final String AGREE = "{\"agreements\":{\"terms\":true,\"privacy\":true,\"age14\":true}}";

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	FakeSocialAuthClient social;

	@BeforeEach
	void setUp() {
		TestProducts.clear(jdbc);
		jdbc.update("delete from member");
		social.reset();
	}

	/** 시작을 부르고, 세션에 담긴 state 를 돌려줍니다. */
	private String start(MockHttpSession session, String provider, String next) throws Exception {
		MvcResult result = mvc.perform(get("/api/auth/oauth/" + provider).param("next", next).session(session))
				.andExpect(status().isFound())
				.andReturn();
		String location = result.getResponse().getHeader("Location");
		assertThat(location).startsWith("https://auth.example/" + provider);
		return location.replaceAll(".*state=([^&]+).*", "$1");
	}

	private MvcResult callback(MockHttpSession session, String provider, String state) throws Exception {
		return mvc.perform(get("/api/auth/oauth/" + provider + "/callback").param("code", "auth-code")
				.param("state", state).session(session)).andExpect(status().isFound()).andReturn();
	}

	private static MockHttpSession sessionOf(MvcResult result) {
		return (MockHttpSession) result.getRequest().getSession(false);
	}

	@Test
	void 처음_온_사람은_약관_동의_후_가입되고_로그인된다() throws Exception {
		MockHttpSession session = new MockHttpSession();
		String state = start(session, "kakao", "/mypage");
		MvcResult back = callback(session, "kakao", state);
		assertThat(back.getResponse().getHeader("Location")).isEqualTo("/signup/social");
		assertThat(social.lastCode).isEqualTo("auth-code");
		assertThat(social.lastRedirectUri).isEqualTo("http://localhost:3000/api/auth/oauth/kakao/callback");
		session = sessionOf(back);

		mvc.perform(get("/api/auth/oauth/pending").session(session))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.provider").value("KAKAO"))
				.andExpect(jsonPath("$.nickname").value("예원"))
				.andExpect(jsonPath("$.next").value("/mypage"));

		// 동의가 빠지면 가입되지 않고, 대기 정보는 남습니다.
		mvc.perform(post("/api/auth/oauth/complete").session(session).contentType(MediaType.APPLICATION_JSON)
				.content(AGREE.replace("\"age14\":true", "\"age14\":false")))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("AGREEMENT_REQUIRED"));

		MvcResult done = mvc.perform(post("/api/auth/oauth/complete").session(session)
				.contentType(MediaType.APPLICATION_JSON).content(AGREE))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.loginId").isEmpty())
				.andExpect(jsonPath("$.name").value("예원"))
				.andReturn();
		MockHttpSession loggedIn = sessionOf(done);

		mvc.perform(get("/api/auth/me").session(loggedIn))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.provider").value("KAKAO"))
				.andExpect(jsonPath("$.email").isEmpty());
		// 가입이 끝나면 대기 정보는 사라집니다.
		mvc.perform(get("/api/auth/oauth/pending").session(loggedIn)).andExpect(status().isNotFound());
		assertThat(jdbc.queryForObject("select provider_user_id from member where provider = 'KAKAO'", String.class))
				.isEqualTo("kakao-1");
	}

	@Test
	void 이미_가입한_회원은_바로_로그인되고_돌아갈_경로로_간다() throws Exception {
		MockHttpSession session = new MockHttpSession();
		MvcResult back = callback(session, "naver", start(session, "naver", "/cart"));
		mvc.perform(post("/api/auth/oauth/complete").session(sessionOf(back)).contentType(MediaType.APPLICATION_JSON)
				.content(AGREE)).andExpect(status().isCreated());

		// 새 브라우저에서 다시 들어옵니다.
		MockHttpSession again = new MockHttpSession();
		MvcResult second = callback(again, "naver", start(again, "naver", "/mypage/orders/1"));
		assertThat(second.getResponse().getHeader("Location")).isEqualTo("/mypage/orders/1");
		mvc.perform(get("/api/auth/me").session(sessionOf(second)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.provider").value("NAVER"));
		assertThat(jdbc.queryForObject("select count(*) from member", Integer.class)).isEqualTo(1);
	}

	@Test
	void 같은_고유번호라도_카카오와_네이버는_다른_회원이다() throws Exception {
		for (String provider : new String[] { "kakao", "naver" }) {
			MockHttpSession session = new MockHttpSession();
			MvcResult back = callback(session, provider, start(session, provider, "/"));
			assertThat(back.getResponse().getHeader("Location")).isEqualTo("/signup/social");
			mvc.perform(post("/api/auth/oauth/complete").session(sessionOf(back))
					.contentType(MediaType.APPLICATION_JSON).content(AGREE)).andExpect(status().isCreated());
		}
		assertThat(jdbc.queryForObject("select count(*) from member", Integer.class)).isEqualTo(2);
	}

	@Test
	void 위조되거나_시작_없이_들어온_복귀는_실패로_보낸다() throws Exception {
		// 시작 없이 들어옴
		assertThat(callback(new MockHttpSession(), "kakao", "anything").getResponse().getHeader("Location"))
				.isEqualTo("/login?error=social_failed");

		// state 가 다름
		MockHttpSession session = new MockHttpSession();
		start(session, "kakao", "/");
		assertThat(callback(session, "kakao", "forged").getResponse().getHeader("Location"))
				.isEqualTo("/login?error=social_failed");

		// 카카오로 시작하고 네이버로 돌아옴
		MockHttpSession other = new MockHttpSession();
		String state = start(other, "kakao", "/");
		assertThat(callback(other, "naver", state).getResponse().getHeader("Location"))
				.isEqualTo("/login?error=social_failed");

		// 한 번 쓴 state 는 다시 쓸 수 없음
		MockHttpSession reused = new MockHttpSession();
		String once = start(reused, "kakao", "/");
		callback(reused, "kakao", once);
		assertThat(callback(reused, "kakao", once).getResponse().getHeader("Location"))
				.isEqualTo("/login?error=social_failed");

		assertThat(jdbc.queryForObject("select count(*) from member", Integer.class)).isZero();
	}

	@Test
	void 취소하거나_카카오가_실패하면_로그인_화면으로_보낸다() throws Exception {
		MockHttpSession session = new MockHttpSession();
		start(session, "kakao", "/");
		mvc.perform(get("/api/auth/oauth/kakao/callback").param("error", "access_denied").session(session))
				.andExpect(status().isFound())
				.andExpect(header().string("Location", "/login?error=social_canceled"));

		social.user = null;
		MockHttpSession failing = new MockHttpSession();
		assertThat(callback(failing, "kakao", start(failing, "kakao", "/")).getResponse().getHeader("Location"))
				.isEqualTo("/login?error=social_failed");
	}

	@Test
	void 키가_없거나_모르는_곳이면_시작하지_않는다() throws Exception {
		social.configured = false;
		mvc.perform(get("/api/auth/oauth/kakao"))
				.andExpect(status().isFound())
				.andExpect(header().string("Location", "/login?error=social_unavailable"));
		mvc.perform(get("/api/auth/oauth/google"))
				.andExpect(status().isFound())
				.andExpect(header().string("Location", "/login?error=social_failed"));
	}

	@Test
	void 다른_사이트로_돌아가는_경로는_첫_화면으로_바꾼다() throws Exception {
		for (String next : new String[] { "//evil.example", "https://evil.example", "/\\evil.example" }) {
			MockHttpSession session = new MockHttpSession();
			MvcResult back = callback(session, "kakao", start(session, "kakao", next));
			mvc.perform(get("/api/auth/oauth/pending").session(sessionOf(back)))
					.andExpect(jsonPath("$.next").value("/"));
		}
	}

	@Test
	void 대기_정보_없이_가입을_마무리할_수_없다() throws Exception {
		mvc.perform(post("/api/auth/oauth/complete").contentType(MediaType.APPLICATION_JSON).content(AGREE))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("SOCIAL_SIGNUP_EXPIRED"));
		mvc.perform(get("/api/auth/oauth/pending")).andExpect(status().isNotFound());
	}

	@Test
	void 탈퇴한_소셜_회원은_처음_온_사람으로_본다() throws Exception {
		jdbc.update("""
				insert into member (provider, provider_user_id, name, agreed_at, withdrawn_at)
				values ('KAKAO', 'old-1', null, now(), now())""");
		social.user = new SocialUser("new-1", null);
		MockHttpSession session = new MockHttpSession();
		MvcResult back = callback(session, "kakao", start(session, "kakao", "/"));
		assertThat(back.getResponse().getHeader("Location")).isEqualTo("/signup/social");
		mvc.perform(get("/api/auth/oauth/pending").session(sessionOf(back)))
				.andExpect(jsonPath("$.nickname").isEmpty());
	}
}
