package team.delete.notteroom.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import team.delete.notteroom.support.TestOrders;
import team.delete.notteroom.support.TestProducts;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OrderApiTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@BeforeEach
	void setUp() {
		TestProducts.clear(jdbc);
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", true, 1);
		TestProducts.product(jdbc, 2, "클리커 B", 21000, "SOLD_OUT", false, 2);
		TestProducts.product(jdbc, 3, "숨긴 상품", 5000, "HIDDEN", false, 3);
		TestProducts.product(jdbc, 4, "클리커 D", 22000, "ON_SALE", false, 4);
		TestProducts.option(jdbc, 11, 1, "HMX V0-T", 0, false, 1);
		TestProducts.option(jdbc, 12, 1, "카일 박스 백축", 1000, false, 2);
		TestProducts.option(jdbc, 13, 1, "품절 옵션", 0, true, 3);
		TestProducts.option(jdbc, 21, 2, "HMX V0-T", 0, false, 1);
		TestProducts.option(jdbc, 31, 3, "HMX V0-T", 0, false, 1);
		TestProducts.option(jdbc, 41, 4, "HMX V0-T", 0, false, 1);
	}

	private ResultActions create(String body) throws Exception {
		return mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(body));
	}

	@Test
	void DB_가격으로_금액을_계산해_결제_대기_주문을_만든다() throws Exception {
		// 19,000 + (19,000 + 1,000) × 2 = 59,000 → 5만 원 이상이라 배송비 0
		create(TestOrders.body("key-1", """
				{"productId":1,"optionId":11,"quantity":1},{"productId":1,"optionId":12,"quantity":2}
				"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.orderNumber").value(org.hamcrest.Matchers.matchesPattern("NR\\d{6}[A-Z0-9]{8}")))
				.andExpect(jsonPath("$.orderName").value("클리커 A 외 1건"))
				.andExpect(jsonPath("$.itemsAmount").value(59000))
				.andExpect(jsonPath("$.couponDiscount").value(0))
				.andExpect(jsonPath("$.shippingFee").value(0))
				.andExpect(jsonPath("$.totalAmount").value(59000));

		Map<String, Object> order = jdbc.queryForMap("select * from orders where idempotency_key = 'key-1'");
		assertThat(order.get("status")).isEqualTo("PENDING");
		assertThat(order.get("total_amount")).isEqualTo(59000);
		assertThat(order.get("made_to_order")).isEqualTo(true);
		assertThat(order.get("orderer_phone")).isEqualTo("01012345678");
		// 이름과 단가는 주문 시점 값을 복사해 둡니다.
		List<Map<String, Object>> items = jdbc.queryForList(
				"select * from order_item where order_id = ? order by id", order.get("id"));
		assertThat(items).hasSize(2);
		assertThat(items.get(1).get("option_name")).isEqualTo("카일 박스 백축");
		assertThat(items.get(1).get("unit_price")).isEqualTo(20000);
		assertThat(items.get(1).get("quantity")).isEqualTo(2);
	}

	@Test
	void 요청에_금액을_넣어_보내도_무시한다() throws Exception {
		String body = TestOrders.body("key-2", """
				{"productId":1,"optionId":11,"quantity":1,"unitPrice":1,"lineAmount":1}
				""").replaceFirst("\\{", "{\"totalAmount\":100,\"shippingFee\":0,");
		create(body)
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.orderName").value("클리커 A"))
				.andExpect(jsonPath("$.itemsAmount").value(19000))
				.andExpect(jsonPath("$.shippingFee").value(3000))
				.andExpect(jsonPath("$.totalAmount").value(22000));
	}

	@Test
	void 같은_키로_다시_부르면_새로_만들지_않고_처음_주문을_돌려준다() throws Exception {
		String first = create(TestOrders.body("key-3", """
				{"productId":1,"optionId":11,"quantity":1}
				""")).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();

		// 내용이 달라도 같은 키면 처음 주문 그대로입니다.
		String second = create(TestOrders.body("key-3", """
				{"productId":4,"optionId":41,"quantity":5}
				""")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();

		assertThat(second).isEqualTo(first);
		assertThat(jdbc.queryForObject("select count(*) from orders", Integer.class)).isEqualTo(1);
	}

	@Test
	void 같은_키의_요청이_동시에_와도_주문은_하나다() throws Exception {
		String body = TestOrders.body("key-4", """
				{"productId":1,"optionId":11,"quantity":1}
				""");
		ExecutorService pool = Executors.newFixedThreadPool(8);
		try {
			List<Callable<Integer>> calls = new ArrayList<>();
			for (int i = 0; i < 8; i++) {
				calls.add(() -> create(body).andReturn().getResponse().getStatus());
			}
			List<Integer> statuses = new ArrayList<>();
			for (Future<Integer> future : pool.invokeAll(calls)) {
				statuses.add(future.get());
			}
			assertThat(statuses).allMatch(code -> code == 201 || code == 200);
			assertThat(statuses).filteredOn(code -> code == 201).hasSize(1);
		}
		finally {
			pool.shutdownNow();
		}
		assertThat(jdbc.queryForObject("select count(*) from orders", Integer.class)).isEqualTo(1);
	}

	@Test
	void 품절이나_숨김_상품이_있으면_409다() throws Exception {
		for (String item : List.of("""
				{"productId":2,"optionId":21,"quantity":1}
				""", """
				{"productId":1,"optionId":13,"quantity":1}
				""", """
				{"productId":3,"optionId":31,"quantity":1}
				""", """
				{"productId":1,"optionId":41,"quantity":1}
				""", """
				{"productId":999,"optionId":11,"quantity":1}
				""")) {
			create(TestOrders.body("key-5", item))
					.andExpect(status().isConflict())
					.andExpect(jsonPath("$.code").value("ITEM_UNAVAILABLE"));
		}
		assertThat(jdbc.queryForObject("select count(*) from orders", Integer.class)).isZero();
	}

	@Test
	void 수량이_범위를_벗어나면_400이다() throws Exception {
		create(TestOrders.body("key-6", """
				{"productId":1,"optionId":11,"quantity":11}
				""")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_QUANTITY"));
	}

	@Test
	void 필수_동의가_빠지면_400이다() throws Exception {
		String item = """
				{"productId":1,"optionId":11,"quantity":1}
				""";
		create(TestOrders.body("key-7", item).replace("\"orderConfirm\":true", "\"orderConfirm\":false"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("AGREEMENT_REQUIRED"));
		create(TestOrders.body("key-7", item).replace("\"guestPrivacy\":true", "\"guestPrivacy\":false"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("AGREEMENT_REQUIRED"));
	}

	@Test
	void 쿠폰을_넣으면_로그인이_필요하다() throws Exception {
		create(TestOrders.body("key-8", """
				{"productId":1,"optionId":11,"quantity":1}
				""").replace("\"memberCouponId\":null", "\"memberCouponId\":5"))
				.andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));
	}

	@Test
	void 입력값이_빠졌거나_형식이_틀리면_400이다() throws Exception {
		String item = """
				{"productId":1,"optionId":11,"quantity":1}
				""";
		String valid = TestOrders.body("key-9", item);
		for (String broken : List.of(
				valid.replace("\"name\":\"김예원\"", "\"name\":\" \""),
				valid.replace("\"phone\":\"01012345678\"", "\"phone\":\"010-1234-5678\""),
				valid.replace("\"email\":\"yewon@example.com\"", "\"email\":\"yewon\""),
				valid.replace("\"postalCode\":\"06236\"", "\"postalCode\":\"\""),
				valid.replace("\"memo\":\"문 앞\"", "\"memo\":\"" + "가".repeat(101) + "\""),
				valid.replace("\"idempotencyKey\":\"key-9\"", "\"idempotencyKey\":\"\""),
				TestOrders.body("key-9", item + "," + item),
				TestOrders.body("key-9", ""))) {
			create(broken).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		}
		assertThat(jdbc.queryForObject("select count(*) from orders", Integer.class)).isZero();
	}
}
