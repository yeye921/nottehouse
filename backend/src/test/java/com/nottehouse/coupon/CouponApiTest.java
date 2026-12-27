package com.nottehouse.coupon;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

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

import com.nottehouse.payment.TossPaymentsClient.Unknown;
import com.nottehouse.support.AdminSession;
import com.nottehouse.support.FakeTossPaymentsClient;
import com.nottehouse.support.TestOrders;
import com.nottehouse.support.TestProducts;
import tools.jackson.databind.ObjectMapper;

/** 쿠폰 발급·등록·주문 적용·사용 처리·되돌리기 (docs/spec.md 6-6, PAY-06, docs/api.md 쿠폰) */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CouponApiTest {

	/** 클리커 A 19,000원. 배송비 3,000원(50,000원 이상 무료) */
	private static final String ONE = "{\"productId\":1,\"optionId\":11,\"quantity\":1}";
	/** 19,000원 × 3 = 57,000원이라 배송비가 0원입니다. */
	private static final String THREE = "{\"productId\":1,\"optionId\":11,\"quantity\":3}";

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	ObjectMapper json;

	@Autowired
	FakeTossPaymentsClient toss;

	@Autowired
	PasswordEncoder encoder;

	private LocalDate today;

	@BeforeEach
	void setUp() {
		toss.reset();
		TestProducts.clear(jdbc);
		jdbc.update("delete from member");
		jdbc.update("update shop_setting set shipping_fee = 3000, free_shipping_threshold = 50000");
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", true, 1);
		TestProducts.option(jdbc, 11, 1, "HMX V0-T", 0, false, 1);
		today = LocalDate.now(ZoneId.of("Asia/Seoul"));
	}

	// ---- 준비 ----

	private long coupon(String name, String type, String code, Integer discount, int min, LocalDate start,
			LocalDate end, Integer validDays, boolean signup) {
		return jdbc.queryForObject("""
				insert into coupon (name, type, code, discount_amount, min_order_amount, start_date, end_date,
					valid_days, signup_auto_issue)
				values (?, ?, ?, ?, ?, ?, ?, ?, ?) returning id
				""", Long.class, name, type, code, discount, min, start, end, validDays, signup);
	}

	private long amountCoupon(String code, int discount, int min) {
		return coupon("2천원 할인", "AMOUNT", code, discount, min, today.minusDays(1), today.plusDays(30), null, false);
	}

	private long freeShippingCoupon(String code) {
		return coupon("무료배송", "FREE_SHIPPING", code, null, 0, today.minusDays(1), today.plusDays(30), null, false);
	}

	private MockHttpSession signup(String loginId) throws Exception {
		return (MockHttpSession) mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"loginId":"%s","password":"correct-horse-battery","name":"김예원","phone":"01012345678",
						 "email":"%s@example.com","agreements":{"terms":true,"privacy":true,"age14":true}}
						""".formatted(loginId, loginId)))
				.andExpect(status().isCreated()).andReturn().getRequest().getSession(false);
	}

	private long memberId(String loginId) {
		return jdbc.queryForObject("select id from member where login_id = ?", Long.class, loginId);
	}

	private ResultActions register(MockHttpSession session, String code) throws Exception {
		var request = post("/api/coupons/register").contentType(MediaType.APPLICATION_JSON)
				.content("{\"code\":\"" + code + "\"}");
		return mvc.perform(session == null ? request : request.session(session));
	}

	private long registered(MockHttpSession session, String code) throws Exception {
		return json.readTree(register(session, code).andExpect(status().isCreated()).andReturn().getResponse()
				.getContentAsString()).path("memberCouponId").asLong();
	}

	private ResultActions order(MockHttpSession session, String key, String item, Long memberCouponId)
			throws Exception {
		String body = TestOrders.body(key, item).replace("\"memberCouponId\":null",
				"\"memberCouponId\":" + memberCouponId);
		return mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(body).session(session));
	}

	private record Placed(String orderNumber, int totalAmount) {
	}

	private Placed placed(ResultActions result) throws Exception {
		var tree = json.readTree(result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
		return new Placed(tree.path("orderNumber").asString(), tree.path("totalAmount").asInt());
	}

	private ResultActions confirm(MockHttpSession session, Placed placed) throws Exception {
		return mvc.perform(post("/api/payments/confirm").contentType(MediaType.APPLICATION_JSON).session(session)
				.content("{\"paymentKey\":\"pk-%s\",\"orderNumber\":\"%s\",\"amount\":%d}"
						.formatted(placed.orderNumber(), placed.orderNumber(), placed.totalAmount())));
	}

	private Long usedOrderId(long memberCouponId) {
		return jdbc.queryForObject("select used_order_id from member_coupon where id = ?", Long.class,
				memberCouponId);
	}

	private String orderStatus(String orderNumber) {
		return jdbc.queryForObject("select status from orders where order_number = ?", String.class, orderNumber);
	}

	// ---- 코드 등록, 쿠폰함 ----

	@Test
	void 코드를_등록하면_쿠폰함에_사용_가능으로_보인다() throws Exception {
		amountCoupon("WELCOME2000", 2000, 20000);
		MockHttpSession member = signup("yewon97");

		register(member, " welcome2000 ")
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.name").value("2천원 할인"))
				.andExpect(jsonPath("$.status").value("AVAILABLE"))
				.andExpect(jsonPath("$.expiresOn").value(today.plusDays(30).toString()));

		mvc.perform(get("/api/coupons/me").session(member))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.coupons.length()").value(1))
				.andExpect(jsonPath("$.coupons[0].type").value("AMOUNT"))
				.andExpect(jsonPath("$.coupons[0].discountAmount").value(2000))
				.andExpect(jsonPath("$.coupons[0].minOrderAmount").value(20000));
	}

	@Test
	void 코드_등록_오류() throws Exception {
		amountCoupon("WELCOME2000", 2000, 20000);
		coupon("지난 쿠폰", "AMOUNT", "OLDONE", 1000, 5000, today.minusDays(10), today.minusDays(1), null, false);
		long stopped = amountCoupon("STOPPED1", 1000, 5000);
		jdbc.update("update coupon set stopped = true where id = ?", stopped);
		MockHttpSession member = signup("yewon97");

		register(null, "WELCOME2000").andExpect(status().isUnauthorized());
		register(member, " ").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		register(member, "NOPE").andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("COUPON_NOT_FOUND"));
		register(member, "OLDONE").andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("COUPON_NOT_REGISTERABLE"));
		register(member, "STOPPED1").andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("COUPON_NOT_REGISTERABLE"));
		register(member, "WELCOME2000").andExpect(status().isCreated());
		register(member, "WELCOME2000").andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("COUPON_ALREADY_REGISTERED"));
	}

	@Test
	void 쿠폰함은_로그인이_필요하고_내_쿠폰만_보인다() throws Exception {
		amountCoupon("WELCOME2000", 2000, 20000);
		MockHttpSession owner = signup("yewon97");
		MockHttpSession other = signup("other97");
		register(owner, "WELCOME2000").andExpect(status().isCreated());

		mvc.perform(get("/api/coupons/me")).andExpect(status().isUnauthorized());
		mvc.perform(get("/api/coupons/me").session(other))
				.andExpect(jsonPath("$.coupons.length()").value(0));
	}

	@Test
	void 쿠폰함_상태는_사용_중지_기간_지남을_구분한다() throws Exception {
		long stopped = amountCoupon("STOPPED1", 1000, 5000);
		amountCoupon("EXPIRED1", 1000, 5000);
		MockHttpSession member = signup("yewon97");
		register(member, "STOPPED1").andExpect(status().isCreated());
		long expiredHeld = registered(member, "EXPIRED1");
		jdbc.update("update coupon set stopped = true where id = ?", stopped);
		jdbc.update("update member_coupon set expires_on = ? where id = ?", today.minusDays(1), expiredHeld);

		String body = mvc.perform(get("/api/coupons/me").session(member)).andReturn().getResponse()
				.getContentAsString();
		assertThat(body).contains("\"STOPPED\"").contains("\"EXPIRED\"");
	}

	// ---- 가입 자동 지급, 탈퇴 ----

	@Test
	void 가입하면_자동_지급_쿠폰이_받은_날부터_30일로_들어온다() throws Exception {
		coupon("가입 무료배송", "FREE_SHIPPING", null, null, 0, today.minusDays(1), today.plusDays(365), 30, true);
		coupon("끝난 가입 쿠폰", "FREE_SHIPPING", null, null, 0, today.minusDays(10), today.minusDays(1), 30, true);
		long stopped = coupon("중지된 가입 쿠폰", "FREE_SHIPPING", null, null, 0, today.minusDays(1), today.plusDays(10),
				30, true);
		jdbc.update("update coupon set stopped = true where id = ?", stopped);

		MockHttpSession member = signup("yewon97");

		mvc.perform(get("/api/coupons/me").session(member))
				.andExpect(jsonPath("$.coupons.length()").value(1))
				.andExpect(jsonPath("$.coupons[0].name").value("가입 무료배송"))
				.andExpect(jsonPath("$.coupons[0].type").value("FREE_SHIPPING"))
				.andExpect(jsonPath("$.coupons[0].expiresOn").value(today.plusDays(29).toString()));
	}

	@Test
	void 탈퇴하면_쓰지_않은_쿠폰만_지운다() throws Exception {
		amountCoupon("UNUSED1", 1000, 5000);
		freeShippingCoupon("FREESHIP");
		MockHttpSession member = signup("yewon97");
		register(member, "UNUSED1").andExpect(status().isCreated());
		long used = registered(member, "FREESHIP");
		Placed placed = placed(order(member, "k1", ONE, used));
		toss.confirmResult = FakeTossPaymentsClient.done("카드", placed.totalAmount());
		confirm(member, placed).andExpect(status().isOk());

		mvc.perform(delete("/api/members/me").session(member).contentType(MediaType.APPLICATION_JSON)
				.content("{\"password\":\"correct-horse-battery\"}"))
				.andExpect(status().is2xxSuccessful());

		assertThat(jdbc.queryForList("select id from member_coupon", Long.class)).containsExactly(used);
	}

	// ---- 주문 적용 ----

	@Test
	void 정액_쿠폰은_상품_금액에서_빼고_무료배송_쿠폰은_배송비만큼_뺀다() throws Exception {
		amountCoupon("WELCOME2000", 2000, 10000);
		freeShippingCoupon("FREESHIP");
		MockHttpSession member = signup("yewon97");
		long amount = registered(member, "WELCOME2000");
		long free = registered(member, "FREESHIP");

		order(member, "amount", ONE, amount)
				.andExpect(jsonPath("$.couponDiscount").value(2000))
				.andExpect(jsonPath("$.shippingFee").value(3000))
				.andExpect(jsonPath("$.totalAmount").value(20000));
		order(member, "free", ONE, free)
				.andExpect(jsonPath("$.couponDiscount").value(3000))
				.andExpect(jsonPath("$.shippingFee").value(3000))
				.andExpect(jsonPath("$.totalAmount").value(19000));

		// 주문을 만들 때는 사용 처리하지 않습니다.
		assertThat(usedOrderId(amount)).isNull();
	}

	@Test
	void 쓸_수_없는_쿠폰은_주문을_만들지_않는다() throws Exception {
		amountCoupon("BIGMIN", 2000, 30000);
		freeShippingCoupon("FREESHIP");
		long stopped = amountCoupon("STOPPED1", 1000, 5000);
		amountCoupon("EXPIRED1", 1000, 5000);
		MockHttpSession member = signup("yewon97");
		MockHttpSession other = signup("other97");
		long bigMin = registered(member, "BIGMIN");
		long free = registered(member, "FREESHIP");
		long stoppedHeld = registered(member, "STOPPED1");
		long expiredHeld = registered(member, "EXPIRED1");
		jdbc.update("update coupon set stopped = true where id = ?", stopped);
		jdbc.update("update member_coupon set expires_on = ? where id = ?", today.minusDays(1), expiredHeld);

		for (Object[] c : new Object[][] { { "min", ONE, bigMin }, { "free0", THREE, free },
				{ "stopped", ONE, stoppedHeld }, { "expired", ONE, expiredHeld }, { "missing", ONE, 999999L } }) {
			order(member, (String) c[0], (String) c[1], (Long) c[2])
					.andExpect(status().isConflict())
					.andExpect(jsonPath("$.code").value("COUPON_NOT_USABLE"));
		}
		// 남의 쿠폰
		order(other, "others", ONE, free)
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("COUPON_NOT_USABLE"));
		assertThat(jdbc.queryForObject("select count(*) from orders", Integer.class)).isZero();
	}

	// ---- 결제 승인 때 사용 처리 ----

	@Test
	void 승인되면_쿠폰이_사용_처리되고_같은_쿠폰의_다른_주문은_승인되지_않는다() throws Exception {
		freeShippingCoupon("FREESHIP");
		MockHttpSession member = signup("yewon97");
		long held = registered(member, "FREESHIP");
		Placed first = placed(order(member, "k1", ONE, held));
		Placed second = placed(order(member, "k2", ONE, held));
		toss.confirmResult = FakeTossPaymentsClient.done("카드", first.totalAmount());

		confirm(member, first).andExpect(status().isOk());
		confirm(member, second)
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("COUPON_NOT_USABLE"));

		assertThat(usedOrderId(held)).isNotNull();
		assertThat(orderStatus(second.orderNumber())).isEqualTo("FAILED");
		assertThat(toss.confirmCalls).hasSize(1);
		mvc.perform(get("/api/coupons/me").session(member))
				.andExpect(jsonPath("$.coupons[0].status").value("USED"));
	}

	@Test
	void 같은_쿠폰의_두_주문을_동시에_승인해도_하나만_승인된다() throws Exception {
		freeShippingCoupon("FREESHIP");
		MockHttpSession member = signup("yewon97");
		long held = registered(member, "FREESHIP");
		List<Placed> placedOrders = new ArrayList<>();
		for (int i = 0; i < 5; i++) {
			placedOrders.add(placed(order(member, "k" + i, ONE, held)));
		}
		toss.confirmResult = FakeTossPaymentsClient.done("카드", placedOrders.get(0).totalAmount());

		CountDownLatch start = new CountDownLatch(1);
		ExecutorService pool = Executors.newFixedThreadPool(placedOrders.size());
		try {
			List<Future<Integer>> results = new ArrayList<>();
			for (Placed placed : placedOrders) {
				Callable<Integer> call = () -> {
					start.await();
					return confirm(member, placed).andReturn().getResponse().getStatus();
				};
				results.add(pool.submit(call));
			}
			start.countDown();
			int ok = 0;
			for (Future<Integer> result : results) {
				ok += result.get() == 200 ? 1 : 0;
			}
			assertThat(ok).isEqualTo(1);
		}
		finally {
			pool.shutdownNow();
		}
		assertThat(toss.confirmCalls).hasSize(1);
		assertThat(jdbc.queryForObject("select count(*) from orders where status = 'PAID'", Integer.class))
				.isEqualTo(1);
	}

	@Test
	void 승인_직전에_쿠폰이_중지되면_토스를_부르지_않는다() throws Exception {
		long coupon = freeShippingCoupon("FREESHIP");
		MockHttpSession member = signup("yewon97");
		long held = registered(member, "FREESHIP");
		Placed placed = placed(order(member, "k1", ONE, held));
		jdbc.update("update coupon set stopped = true where id = ?", coupon);

		confirm(member, placed)
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("COUPON_NOT_USABLE"));
		assertThat(toss.confirmCalls).isEmpty();
		assertThat(usedOrderId(held)).isNull();
		assertThat(orderStatus(placed.orderNumber())).isEqualTo("FAILED");
	}

	@Test
	void 승인이_실패하면_쿠폰을_되돌린다() throws Exception {
		freeShippingCoupon("FREESHIP");
		MockHttpSession member = signup("yewon97");
		long held = registered(member, "FREESHIP");
		Placed placed = placed(order(member, "k1", ONE, held));
		toss.confirmResult = FakeTossPaymentsClient.rejected(400, "REJECT_CARD_COMPANY", "카드사에서 거절했습니다.");

		confirm(member, placed).andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("PAYMENT_FAILED"));

		assertThat(usedOrderId(held)).isNull();
		// 되돌린 쿠폰으로 새 주문을 승인할 수 있습니다.
		Placed retry = placed(order(member, "k2", ONE, held));
		toss.confirmResult = FakeTossPaymentsClient.done("카드", retry.totalAmount());
		confirm(member, retry).andExpect(status().isOk());
	}

	@Test
	void 응답을_받지_못한_승인은_쿠폰을_쓴_채로_둔다() throws Exception {
		freeShippingCoupon("FREESHIP");
		MockHttpSession member = signup("yewon97");
		long held = registered(member, "FREESHIP");
		Placed placed = placed(order(member, "k1", ONE, held));
		toss.confirmResult = new Unknown("timeout");

		confirm(member, placed).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CONFIRMING"));

		assertThat(usedOrderId(held)).isNotNull();
	}

	// ---- 취소 승인 때 되돌리기 ----

	@Test
	void 취소_승인하면_기간이_남은_쿠폰만_되돌린다() throws Exception {
		AdminSession.createAdmin(jdbc, encoder);
		AdminSession admin = AdminSession.login(mvc);
		freeShippingCoupon("FREESHIP");
		amountCoupon("WELCOME2000", 2000, 10000);
		MockHttpSession member = signup("yewon97");
		long alive = registered(member, "FREESHIP");
		long expiring = registered(member, "WELCOME2000");
		Placed first = paidOrder(member, "k1", alive);
		Placed second = paidOrder(member, "k2", expiring);
		jdbc.update("update member_coupon set expires_on = ? where id = ?", today.minusDays(1), expiring);

		for (Placed placed : List.of(first, second)) {
			jdbc.update("""
					update orders set status = 'CANCEL_REQUESTED', cancel_requested_from = 'PAID',
						cancel_requested_at = now(), cancel_reason = 'CHANGED_MIND' where order_number = ?
					""", placed.orderNumber());
			mvc.perform(admin.apply(post("/api/admin/orders/" + placed.orderNumber() + "/cancel-approve")))
					.andExpect(status().isOk())
					.andExpect(jsonPath("$.coupon.name").exists());
		}

		assertThat(usedOrderId(alive)).isNull();
		assertThat(usedOrderId(expiring)).isNotNull();
	}

	private Placed paidOrder(MockHttpSession member, String key, long held) throws Exception {
		Placed placed = placed(order(member, key, ONE, held));
		toss.confirmResult = FakeTossPaymentsClient.done("카드", placed.totalAmount());
		confirm(member, placed).andExpect(status().isOk());
		return placed;
	}

	// ---- 관리자 ----

	@Test
	void 관리자는_쿠폰을_만들고_중지하고_목록에서_받은_수와_쓴_수를_본다() throws Exception {
		AdminSession.createAdmin(jdbc, encoder);
		AdminSession admin = AdminSession.login(mvc);

		String created = mvc.perform(admin.apply(post("/api/admin/coupons")).contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"name":"가입 무료배송 쿠폰","type":"FREE_SHIPPING","code":"free30","discountAmount":null,
						 "minOrderAmount":0,"startDate":"%s","endDate":"%s","validDays":30,"signupAutoIssue":true}
						""".formatted(today, today.plusDays(365))))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.code").value("FREE30"))
				.andExpect(jsonPath("$.issuedCount").value(0))
				.andReturn().getResponse().getContentAsString();
		long id = json.readTree(created).path("id").asLong();

		signup("yewon97");
		mvc.perform(get("/api/admin/coupons").session(admin.session()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.coupons[0].issuedCount").value(1))
				.andExpect(jsonPath("$.coupons[0].usedCount").value(0));

		mvc.perform(admin.apply(patch("/api/admin/coupons/" + id)).contentType(MediaType.APPLICATION_JSON)
				.content("{\"stopped\":true}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.stopped").value(true));
		mvc.perform(admin.apply(patch("/api/admin/coupons/999999")).contentType(MediaType.APPLICATION_JSON)
				.content("{\"stopped\":true}"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("COUPON_NOT_FOUND"));
	}

	@Test
	void 관리자_쿠폰_만들기_검사() throws Exception {
		AdminSession.createAdmin(jdbc, encoder);
		AdminSession admin = AdminSession.login(mvc);
		amountCoupon("TAKEN1", 1000, 5000);
		String valid = """
				{"name":"할인","type":"AMOUNT","code":"NEWCODE","discountAmount":2000,"minOrderAmount":10000,
				 "startDate":"%s","endDate":"%s","validDays":null,"signupAutoIssue":false}
				""".formatted(today, today.plusDays(10));

		String[][] invalid = {
				{ "\"name\":\"할인\"", "\"name\":\" \"" },
				{ "\"code\":\"NEWCODE\"", "\"code\":\"AB-1\"" },
				{ "\"minOrderAmount\":10000", "\"minOrderAmount\":2000" },
				{ "\"discountAmount\":2000", "\"discountAmount\":0" },
				{ "\"validDays\":null", "\"validDays\":366" },
				{ "\"code\":\"NEWCODE\"", "\"code\":null" },
				{ "\"startDate\":\"" + today + "\"", "\"startDate\":\"" + today.plusDays(11) + "\"" },
				{ "\"type\":\"AMOUNT\"", "\"type\":\"FREE_SHIPPING\"" } };
		for (String[] change : invalid) {
			assertThat(valid).contains(change[0]);
			mvc.perform(admin.apply(post("/api/admin/coupons")).contentType(MediaType.APPLICATION_JSON)
					.content(valid.replace(change[0], change[1])))
					.andExpect(status().isBadRequest())
					.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		}
		mvc.perform(admin.apply(post("/api/admin/coupons")).contentType(MediaType.APPLICATION_JSON)
				.content(valid.replace("NEWCODE", "taken1")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("COUPON_CODE_TAKEN"));
		mvc.perform(post("/api/admin/coupons").contentType(MediaType.APPLICATION_JSON).content(valid))
				.andExpect(status().is4xxClientError());
		mvc.perform(admin.apply(post("/api/admin/coupons")).contentType(MediaType.APPLICATION_JSON).content(valid))
				.andExpect(status().isCreated());
	}
}
