package team.delete.notteroom.order;

import static org.assertj.core.api.Assertions.assertThat;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import team.delete.notteroom.support.TestOrders;
import team.delete.notteroom.support.TestProducts;
import tools.jackson.databind.ObjectMapper;

/** 회원 주문 연결 (O-04, O-08, docs/api.md 주문 생성) */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MemberOrderApiTest {

	private static final String ITEM = "{\"productId\":1,\"optionId\":11,\"quantity\":1}";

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

	private MockHttpSession signup(String loginId) throws Exception {
		return (MockHttpSession) mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"loginId":"%s","password":"correct-horse-battery","name":"김예원","phone":"01012345678",
						 "email":"%s@example.com","agreements":{"terms":true,"privacy":true,"age14":true}}
						""".formatted(loginId, loginId)))
				.andExpect(status().isCreated()).andReturn().getRequest().getSession(false);
	}

	private ResultActions createOrder(MockHttpSession session, String body) throws Exception {
		var request = post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(body);
		return mvc.perform(session == null ? request : request.session(session));
	}

	private String orderNumberOf(ResultActions result) throws Exception {
		return json.readTree(result.andReturn().getResponse().getContentAsString()).path("orderNumber").asString();
	}

	private Long memberIdOf(String orderNumber) {
		return jdbc.queryForObject("select member_id from orders where order_number = ?", Long.class, orderNumber);
	}

	@Test
	void 로그인한_회원의_주문은_회원에게_연결되고_비회원_주문은_비어_있다() throws Exception {
		MockHttpSession member = signup("yewon97");
		Long memberId = jdbc.queryForObject("select id from member where login_id = 'yewon97'", Long.class);

		String memberOrder = orderNumberOf(createOrder(member, TestOrders.body("member-key", ITEM))
				.andExpect(status().isCreated()));
		String guestOrder = orderNumberOf(createOrder(null, TestOrders.body("guest-key", ITEM))
				.andExpect(status().isCreated()));

		assertThat(memberIdOf(memberOrder)).isEqualTo(memberId);
		assertThat(memberIdOf(guestOrder)).isNull();
	}

	@Test
	void 회원은_개인정보_동의_없이_주문할_수_있고_비회원은_여전히_필요하다() throws Exception {
		String noPrivacy = TestOrders.body("no-privacy", ITEM).replace("\"guestPrivacy\":true", "\"guestPrivacy\":false");

		createOrder(signup("yewon97"), noPrivacy).andExpect(status().isCreated());
		createOrder(null, noPrivacy.replace("no-privacy", "no-privacy-guest"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("AGREEMENT_REQUIRED"));
	}

	@Test
	void 회원도_주문_확인_동의는_필요하다() throws Exception {
		String noConfirm = TestOrders.body("no-confirm", ITEM).replace("\"orderConfirm\":true", "\"orderConfirm\":false");

		createOrder(signup("yewon97"), noConfirm)
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("AGREEMENT_REQUIRED"));
	}

	@Test
	void 쿠폰_기능_전에는_회원이_쿠폰을_보내면_409이다() throws Exception {
		String withCoupon = TestOrders.body("coupon-key", ITEM).replace("\"memberCouponId\":null", "\"memberCouponId\":1");

		createOrder(signup("yewon97"), withCoupon)
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("COUPON_NOT_USABLE"));
		createOrder(null, withCoupon.replace("coupon-key", "coupon-guest"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));
	}

}
