package team.delete.notteroom.order.lookup;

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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import team.delete.notteroom.support.TestOrders;
import team.delete.notteroom.support.TestProducts;
import tools.jackson.databind.ObjectMapper;

/** 내 주문 목록·상세와 회원 취소 신청 (M-12, O-11, PAY-09) */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MyOrderApiTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	ObjectMapper json;

	int seq;

	@BeforeEach
	void setUp() {
		TestProducts.clear(jdbc);
		jdbc.update("delete from member");
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", true, 1);
		TestProducts.option(jdbc, 11, 1, "HMX V0-T", 0, false, 1);
		TestProducts.product(jdbc, 2, "키링 B", 9000, "ON_SALE", true, 2);
		TestProducts.option(jdbc, 21, 2, "기본", 0, false, 1);
		TestProducts.image(jdbc, 1, "/images/uploads/a.jpg", "MAIN", 1);
		TestProducts.image(jdbc, 2, "/images/uploads/b.jpg", "MAIN", 1);
	}

	private MockHttpSession signup(String loginId) throws Exception {
		return (MockHttpSession) mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"loginId":"%s","password":"correct-horse-battery","name":"김예원","phone":"01099990000",
						 "email":"%s@example.com","agreements":{"terms":true,"privacy":true,"age14":true}}
						""".formatted(loginId, loginId)))
				.andExpect(status().isCreated()).andReturn().getRequest().getSession(false);
	}

	/** 주문을 만들고 상태를 바꿔 둡니다. 주문자 번호는 TestOrders의 01012345678입니다. */
	private String order(MockHttpSession session, String status, String items) throws Exception {
		seq++;
		var request = post("/api/orders").contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body("my-" + seq, items));
		String body = mvc.perform(session == null ? request : request.session(session))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		String orderNumber = json.readTree(body).path("orderNumber").asString();
		jdbc.update("update orders set status = ? where order_number = ?", status, orderNumber);
		return orderNumber;
	}

	private String order(MockHttpSession session, String status) throws Exception {
		return order(session, status, "{\"productId\":1,\"optionId\":11,\"quantity\":1}");
	}

	private ResultActions cancel(MockHttpSession session, String orderNumber, String phoneField) throws Exception {
		var request = post("/api/orders/" + orderNumber + "/cancel-request").contentType(MediaType.APPLICATION_JSON)
				.content("{%s\"reason\":\"CHANGED_MIND\"}".formatted(phoneField));
		return mvc.perform(session == null ? request : request.session(session));
	}

	private String statusOf(String orderNumber) {
		return jdbc.queryForObject("select status from orders where order_number = ?", String.class, orderNumber);
	}

	@Test
	void 내_주문만_최근_주문부터_보이고_결제_전_주문은_숨긴다() throws Exception {
		MockHttpSession me = signup("yewon97");
		String first = order(me, "PAID");
		String second = order(me, "SHIPPED", """
				{"productId":2,"optionId":21,"quantity":1},{"productId":1,"optionId":11,"quantity":1}""");
		order(me, "PENDING");
		order(signup("other97"), "PAID");
		order(null, "PAID");

		mvc.perform(get("/api/orders").session(me))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.orders.length()").value(2))
				.andExpect(jsonPath("$.orders[0].orderNumber").value(second))
				.andExpect(jsonPath("$.orders[0].status").value("SHIPPED"))
				.andExpect(jsonPath("$.orders[0].thumbnailUrl").value("/images/uploads/b.jpg"))
				.andExpect(jsonPath("$.orders[0].totalAmount").value(31000))
				.andExpect(jsonPath("$.orders[1].orderNumber").value(first))
				.andExpect(jsonPath("$.orders[1].thumbnailUrl").value("/images/uploads/a.jpg"));
	}

	@Test
	void 주문이_없으면_빈_배열이다() throws Exception {
		mvc.perform(get("/api/orders").session(signup("yewon97")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.orders.length()").value(0));
	}

	@Test
	void 로그인하지_않으면_401이다() throws Exception {
		mvc.perform(get("/api/orders"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));
		mvc.perform(get("/api/orders/NR000000000000"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));
	}

	@Test
	void 내_주문_상세는_번호_없이_보고_남의_주문과_결제_전_주문은_404이다() throws Exception {
		MockHttpSession me = signup("yewon97");
		String mine = order(me, "PREPARING");
		String pending = order(me, "PENDING");
		String others = order(signup("other97"), "PAID");
		String guest = order(null, "PAID");

		mvc.perform(get("/api/orders/" + mine.toLowerCase()).session(me))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.orderNumber").value(mine))
				.andExpect(jsonPath("$.items[0].thumbnailUrl").value("/images/uploads/a.jpg"))
				.andExpect(jsonPath("$.cancelable").value(true));
		for (String number : new String[] { pending, others, guest, "NR000000000000" }) {
			mvc.perform(get("/api/orders/" + number).session(me))
					.andExpect(status().isNotFound())
					.andExpect(jsonPath("$.code").value("ORDER_NOT_FOUND"));
		}
	}

	@Test
	void 회원은_자기_주문을_휴대폰_번호_없이_취소_신청한다() throws Exception {
		MockHttpSession me = signup("yewon97");
		String mine = order(me, "PAID");

		cancel(me, mine, "").andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CANCEL_REQUESTED"));
		assertThat(statusOf(mine)).isEqualTo("CANCEL_REQUESTED");
	}

	@Test
	void 남의_회원_주문은_번호_없이_취소할_수_없고_번호가_맞으면_된다() throws Exception {
		String others = order(signup("other97"), "PAID");
		MockHttpSession me = signup("yewon97");

		cancel(me, others, "").andExpect(status().isBadRequest());
		cancel(null, others, "").andExpect(status().isBadRequest());
		cancel(me, others, "\"phone\":\"01000000000\",").andExpect(status().isNotFound());
		assertThat(statusOf(others)).isEqualTo("PAID");

		// 주문번호와 주문자 번호를 아는 사람은 비회원 조회처럼 신청할 수 있습니다.
		cancel(me, others, "\"phone\":\"01012345678\",").andExpect(status().isOk());
		assertThat(statusOf(others)).isEqualTo("CANCEL_REQUESTED");
	}
}
