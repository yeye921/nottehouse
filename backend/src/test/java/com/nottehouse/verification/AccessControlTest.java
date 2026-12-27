package com.nottehouse.verification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import com.nottehouse.support.AdminSession;
import com.nottehouse.support.FakeTossPaymentsClient;
import com.nottehouse.support.TestOrders;
import com.nottehouse.support.TestProducts;
import tools.jackson.databind.ObjectMapper;

/**
 * 점검 3. 권한 없는 조회·변경.
 * 주문번호만 바꿔 남의 주문을 보거나 바꾸는 경우, 로그인 없이·일반 회원으로 관리자 API를 부르는 경우를 확인합니다.
 * 회원이 남의 회원 주문을 상세 조회하는 경우와 휴대폰 번호 없이 취소하는 경우는 MyOrderApiTest 가 이미 확인합니다.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AccessControlTest {

	private static final int TOTAL = 22000;
	private static final String ITEM = "{\"productId\":1,\"optionId\":11,\"quantity\":1}";
	/** TestOrders 의 주문자 휴대폰 번호 */
	private static final String OWNER_PHONE = "01012345678";

	/** 관리자 API 전체. 경로의 번호는 있어도 없어도 되며, 권한 검사가 먼저 막는지만 봅니다. */
	private static final List<Endpoint> ADMIN_ENDPOINTS = List.of(
			new Endpoint(HttpMethod.GET, "/api/admin/me"),
			new Endpoint(HttpMethod.GET, "/api/admin/orders"),
			new Endpoint(HttpMethod.GET, "/api/admin/orders/NR000000AAAAAAAA"),
			new Endpoint(HttpMethod.PATCH, "/api/admin/orders/NR000000AAAAAAAA"),
			new Endpoint(HttpMethod.POST, "/api/admin/orders/NR000000AAAAAAAA/cancel-approve"),
			new Endpoint(HttpMethod.POST, "/api/admin/orders/NR000000AAAAAAAA/cancel-reject"),
			new Endpoint(HttpMethod.POST, "/api/admin/orders/NR000000AAAAAAAA/returns/1/collect"),
			new Endpoint(HttpMethod.POST, "/api/admin/orders/NR000000AAAAAAAA/returns/1/complete"),
			new Endpoint(HttpMethod.POST, "/api/admin/orders/NR000000AAAAAAAA/returns/1/reject"),
			new Endpoint(HttpMethod.GET,
					"/api/admin/return-photos/2026/12/00000000-0000-0000-0000-000000000000.jpg"),
			new Endpoint(HttpMethod.GET, "/api/admin/popup"),
			new Endpoint(HttpMethod.PUT, "/api/admin/popup"),
			new Endpoint(HttpMethod.GET, "/api/admin/categories"),
			new Endpoint(HttpMethod.POST, "/api/admin/categories"),
			new Endpoint(HttpMethod.PUT, "/api/admin/categories/order"),
			new Endpoint(HttpMethod.PUT, "/api/admin/categories/1"),
			new Endpoint(HttpMethod.DELETE, "/api/admin/categories/1"),
			new Endpoint(HttpMethod.GET, "/api/admin/coupons"),
			new Endpoint(HttpMethod.POST, "/api/admin/coupons"),
			new Endpoint(HttpMethod.PATCH, "/api/admin/coupons/1"),
			new Endpoint(HttpMethod.GET, "/api/admin/products"),
			new Endpoint(HttpMethod.GET, "/api/admin/products/1"),
			new Endpoint(HttpMethod.POST, "/api/admin/products"),
			new Endpoint(HttpMethod.PUT, "/api/admin/products/1"),
			new Endpoint(HttpMethod.DELETE, "/api/admin/products/1"),
			new Endpoint(HttpMethod.GET, "/api/admin/settings"),
			new Endpoint(HttpMethod.PUT, "/api/admin/settings"),
			new Endpoint(HttpMethod.POST, "/api/admin/uploads"));

	private record Endpoint(HttpMethod method, String path) {
	}

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	ObjectMapper json;

	@Autowired
	FakeTossPaymentsClient toss;

	@BeforeEach
	void setUp() {
		toss.reset();
		toss.confirmResult = FakeTossPaymentsClient.done("카드", TOTAL);
		TestProducts.clear(jdbc);
		jdbc.update("delete from member");
		jdbc.update("update shop_setting set shipping_fee = 3000, free_shipping_threshold = 50000");
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", false, 1);
		TestProducts.option(jdbc, 11, 1, "기본", 0, false, 1);
	}

	private MockHttpSession signup(String loginId) throws Exception {
		return (MockHttpSession) mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"loginId":"%s","password":"correct-horse-battery","name":"김예원","phone":"01012345678",
						 "email":"%s@example.com","agreements":{"terms":true,"privacy":true,"age14":true}}
						""".formatted(loginId, loginId)))
				.andExpect(status().isCreated()).andReturn().getRequest().getSession(false);
	}

	/** 결제까지 마친 주문의 주문번호 */
	private String paidOrder(MockHttpSession session, String key) throws Exception {
		var request = post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(TestOrders.body(key, ITEM));
		String orderNumber = json.readTree(mvc.perform(session == null ? request : request.session(session))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
				.path("orderNumber").asString();
		var confirm = post("/api/payments/confirm").contentType(MediaType.APPLICATION_JSON)
				.content("{\"paymentKey\":\"pk-%s\",\"orderNumber\":\"%s\",\"amount\":%d}".formatted(orderNumber,
						orderNumber, TOTAL));
		mvc.perform(session == null ? confirm : confirm.session(session)).andExpect(status().isOk());
		return orderNumber;
	}

	private String statusOf(String orderNumber) {
		return jdbc.queryForObject("select status from orders where order_number = ?", String.class, orderNumber);
	}

	private ResultActions call(Endpoint endpoint, MockHttpSession session, String csrfToken) throws Exception {
		var builder = request(endpoint.method(), endpoint.path()).contentType(MediaType.APPLICATION_JSON).content("{}");
		if (session != null) {
			builder.session(session);
		}
		if (csrfToken != null) {
			builder.cookie(new Cookie("XSRF-TOKEN", csrfToken)).header("X-XSRF-TOKEN", csrfToken);
		}
		return mvc.perform(builder);
	}

	// ---- 관리자 API ----

	@Test
	void 로그인_없이_관리자_API를_부르면_모두_401_또는_403이다() throws Exception {
		String token = AdminSession.fetchCsrfToken(mvc);
		for (Endpoint endpoint : ADMIN_ENDPOINTS) {
			// CSRF 토큰까지 붙여 보내도 로그인이 없으면 401 입니다.
			MvcResult result = call(endpoint, null, token).andReturn();
			assertThat(result.getResponse().getStatus()).as(endpoint.toString()).isEqualTo(401);
			// 토큰 없이 쓰기 요청을 보내면 CSRF 검사에서 먼저 403 입니다.
			int withoutToken = call(endpoint, null, null).andReturn().getResponse().getStatus();
			assertThat(withoutToken).as(endpoint.toString()).isIn(401, 403);
		}
	}

	@Test
	void 일반_회원으로_관리자_API를_부르면_CSRF_토큰이_있어도_모두_403이다() throws Exception {
		MockHttpSession member = signup("member01");
		String token = AdminSession.fetchCsrfToken(mvc);
		for (Endpoint endpoint : ADMIN_ENDPOINTS) {
			call(endpoint, member, token).andExpect(status().isForbidden())
					.andExpect(jsonPath("$.code").value("FORBIDDEN"));
		}
	}

	@Test
	void 회원이_관리자_API로_남의_주문_취소를_승인하지_못한다() throws Exception {
		String orderNumber = paidOrder(null, "guest-cancel");
		mvc.perform(post("/api/orders/{n}/cancel-request", orderNumber).contentType(MediaType.APPLICATION_JSON)
				.content("{\"phone\":\"%s\",\"reason\":\"CHANGED_MIND\"}".formatted(OWNER_PHONE)))
				.andExpect(status().isOk());
		MockHttpSession member = signup("member02");
		String token = AdminSession.fetchCsrfToken(mvc);

		call(new Endpoint(HttpMethod.POST, "/api/admin/orders/" + orderNumber + "/cancel-approve"), member, token)
				.andExpect(status().isForbidden());

		assertThat(statusOf(orderNumber)).isEqualTo("CANCEL_REQUESTED");
	}

	// ---- 남의 주문 ----

	@Test
	void 비회원_조회는_주문번호가_맞아도_휴대폰_번호가_다르면_404이고_내용을_주지_않는다() throws Exception {
		String orderNumber = paidOrder(null, "guest-lookup");
		for (String phone : new String[] { "01099999999", "010-1234-5679", "1234", "" }) {
			MvcResult result = mvc.perform(post("/api/orders/lookup").contentType(MediaType.APPLICATION_JSON)
					.content("{\"orderNumber\":\"%s\",\"phone\":\"%s\"}".formatted(orderNumber, phone)))
					.andReturn();
			assertThat(result.getResponse().getStatus()).isIn(400, 404);
			assertThat(result.getResponse().getContentAsString()).doesNotContain("클리커", "테헤란로");
		}
	}

	@Test
	void 남의_주문은_휴대폰_번호_없이_취소_반품_사진_올리기를_할_수_없다() throws Exception {
		MockHttpSession owner = signup("owner01");
		String orderNumber = paidOrder(owner, "owner-order");
		MockHttpSession other = signup("other01");

		for (MockHttpSession session : new MockHttpSession[] { null, other }) {
			var cancel = post("/api/orders/{n}/cancel-request", orderNumber).contentType(MediaType.APPLICATION_JSON)
					.content("{\"phone\":\"01099999999\",\"reason\":\"CHANGED_MIND\"}");
			mvc.perform(session == null ? cancel : cancel.session(session)).andExpect(status().isNotFound());

			var ret = post("/api/orders/{n}/return-request", orderNumber).contentType(MediaType.APPLICATION_JSON)
					.content("""
							{"phone":"01099999999","type":"RETURN","reason":"CHANGED_MIND","detail":"",
							 "items":[{"orderItemId":1,"quantity":1}],"photoKeys":[]}
							""");
			mvc.perform(session == null ? ret : ret.session(session)).andExpect(status().isNotFound());

			var photo = multipart("/api/orders/{n}/return-photos", orderNumber)
					.file(new MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[] { (byte) 0xFF, (byte) 0xD8,
							(byte) 0xFF, 0 }))
					.param("phone", "01099999999");
			mvc.perform(session == null ? photo : photo.session(session)).andExpect(status().isNotFound());
		}

		assertThat(statusOf(orderNumber)).isEqualTo("PAID");
		assertThat(jdbc.queryForObject("select count(*) from return_request", Integer.class)).isZero();
		assertThat(jdbc.queryForObject("select count(*) from return_photo", Integer.class)).isZero();
	}

	@Test
	void 남의_회원_주문은_다른_회원이_승인할_수_없다() throws Exception {
		MockHttpSession owner = signup("owner02");
		String orderNumber = json.readTree(mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body("owner-pending", ITEM)).session(owner)).andExpect(status().isCreated())
				.andReturn().getResponse().getContentAsString()).path("orderNumber").asString();
		MockHttpSession other = signup("other02");

		for (MockHttpSession session : new MockHttpSession[] { null, other }) {
			var confirm = post("/api/payments/confirm").contentType(MediaType.APPLICATION_JSON)
					.content("{\"paymentKey\":\"pk-x\",\"orderNumber\":\"%s\",\"amount\":%d}".formatted(orderNumber,
							TOTAL));
			mvc.perform(session == null ? confirm : confirm.session(session)).andExpect(status().isForbidden());
		}
		assertThat(toss.confirmCalls).isEmpty();
		assertThat(statusOf(orderNumber)).isEqualTo("PENDING");
	}

	// ---- 남의 쿠폰 ----

	@Test
	void 남의_쿠폰_번호를_넣어_주문하면_409이고_주문이_생기지_않는다() throws Exception {
		MockHttpSession owner = signup("owner03");
		long ownerId = jdbc.queryForObject("select id from member where login_id = 'owner03'", Long.class);
		LocalDate today = LocalDate.now(ZoneId.of("Asia/Seoul"));
		long couponId = jdbc.queryForObject("""
				insert into coupon (name, type, code, discount_amount, min_order_amount, start_date, end_date,
					valid_days, signup_auto_issue)
				values ('5천원', 'AMOUNT', 'OWNER5000', 5000, 10000, ?, ?, null, false) returning id
				""", Long.class, today.minusDays(1), today.plusDays(30));
		long memberCouponId = jdbc.queryForObject("""
				insert into member_coupon (member_id, coupon_id, expires_on) values (?, ?, ?) returning id
				""", Long.class, ownerId, couponId, today.plusDays(30));
		MockHttpSession other = signup("other03");

		mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).session(other)
				.content(TestOrders.body("steal-coupon", ITEM).replace("\"memberCouponId\":null",
						"\"memberCouponId\":" + memberCouponId)))
				.andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("COUPON_NOT_USABLE"));

		assertThat(jdbc.queryForObject("select count(*) from orders", Integer.class)).isZero();
		// 쿠폰함 목록에도 남의 쿠폰은 보이지 않습니다.
		mvc.perform(get("/api/coupons/me").session(other)).andExpect(jsonPath("$.coupons.length()").value(0));
		mvc.perform(get("/api/coupons/me").session(owner)).andExpect(jsonPath("$.coupons.length()").value(1));
	}
}
