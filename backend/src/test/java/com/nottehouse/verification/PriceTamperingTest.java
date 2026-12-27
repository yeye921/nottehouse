package com.nottehouse.verification;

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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.nottehouse.support.FakeTossPaymentsClient;
import com.nottehouse.support.TestOrders;
import com.nottehouse.support.TestProducts;
import tools.jackson.databind.ObjectMapper;

/**
 * 점검 1. 결제 금액 조작.
 * 클라이언트가 바꿔 보낼 수 있는 값(금액, 수량, 상품·옵션 ID)을 바꿔 보내고, 서버가 DB 값으로만 계산하는지 확인합니다.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PriceTamperingTest {

	/** 클리커 A 19,000원 + 옵션 추가금 2,000원, 1개 + 배송비 3,000원 */
	private static final int TOTAL = 24000;
	private static final String ITEM = "{\"productId\":1,\"optionId\":12,\"quantity\":1}";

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
		TestProducts.clear(jdbc);
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", false, 1);
		TestProducts.option(jdbc, 11, 1, "기본", 0, false, 1);
		TestProducts.option(jdbc, 12, 1, "추가금 옵션", 2000, false, 2);
		TestProducts.product(jdbc, 2, "클리커 B", 50000, "ON_SALE", false, 2);
		TestProducts.option(jdbc, 21, 2, "기본", 0, false, 1);
	}

	private ResultActions order(String key, String items) throws Exception {
		return mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body(key, items)));
	}

	private ResultActions orderRaw(String body) throws Exception {
		return mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(body));
	}

	private ResultActions confirm(String orderNumber, String amountJson) throws Exception {
		return mvc.perform(post("/api/payments/confirm").contentType(MediaType.APPLICATION_JSON)
				.content("{\"paymentKey\":\"pk-1\",\"orderNumber\":\"%s\",\"amount\":%s}".formatted(orderNumber,
						amountJson)));
	}

	private int orderCount() {
		return jdbc.queryForObject("select count(*) from orders", Integer.class);
	}

	private String orderNumberOf(ResultActions result) throws Exception {
		return json.readTree(result.andReturn().getResponse().getContentAsString()).path("orderNumber").asString();
	}

	@Test
	void 요청에_금액_필드를_넣어도_DB의_상품가_옵션가_배송비로_계산한다() throws Exception {
		String body = TestOrders.body("tamper-amount", ITEM).replaceFirst("\\{",
				"{\"totalAmount\":100,\"itemsAmount\":100,\"shippingFee\":0,\"unitPrice\":1,");
		orderRaw(body).andExpect(status().isCreated())
				.andExpect(jsonPath("$.itemsAmount").value(21000))
				.andExpect(jsonPath("$.shippingFee").value(3000))
				.andExpect(jsonPath("$.totalAmount").value(TOTAL));
		assertThat(jdbc.queryForObject("select unit_price from order_item", Integer.class)).isEqualTo(21000);
	}

	@Test
	void 수량이_0_음수_11_이상이면_400이고_주문이_생기지_않는다() throws Exception {
		for (String quantity : new String[] { "0", "-1", "-2147483648", "11", "2147483647" }) {
			order("qty-" + quantity, "{\"productId\":1,\"optionId\":11,\"quantity\":%s}".formatted(quantity))
					.andExpect(status().isBadRequest())
					.andExpect(jsonPath("$.code").value("INVALID_QUANTITY"));
		}
		assertThat(orderCount()).isZero();
	}

	@Test
	void 수량이_정수_범위를_넘거나_비어_있으면_400이다() throws Exception {
		for (String quantity : new String[] { "2147483648", "99999999999999999999", "null" }) {
			order("qty-type-" + quantity.hashCode(),
					"{\"productId\":1,\"optionId\":11,\"quantity\":%s}".formatted(quantity))
					.andExpect(status().isBadRequest());
		}
		assertThat(orderCount()).isZero();
	}

	@Test
	void 다른_상품의_옵션을_붙이면_409다() throws Exception {
		// 비싼 상품 2에 싼 상품 1의 옵션을, 또는 그 반대로 붙여 보냅니다.
		order("cross-1", "{\"productId\":2,\"optionId\":11,\"quantity\":1}")
				.andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ITEM_UNAVAILABLE"));
		order("cross-2", "{\"productId\":1,\"optionId\":21,\"quantity\":1}")
				.andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ITEM_UNAVAILABLE"));
		assertThat(orderCount()).isZero();
	}

	@Test
	void 없는_상품이나_옵션_ID는_409다() throws Exception {
		order("missing-1", "{\"productId\":999,\"optionId\":11,\"quantity\":1}").andExpect(status().isConflict());
		order("missing-2", "{\"productId\":1,\"optionId\":999,\"quantity\":1}").andExpect(status().isConflict());
		order("missing-3", "{\"productId\":-1,\"optionId\":-1,\"quantity\":1}").andExpect(status().isConflict());
		assertThat(orderCount()).isZero();
	}

	@Test
	void 같은_상품_옵션을_두_줄로_나눠_수량_제한을_넘기지_못한다() throws Exception {
		order("split", ITEM + "," + ITEM).andExpect(status().isBadRequest());
		assertThat(orderCount()).isZero();
	}

	@Test
	void 승인_금액이_주문_금액과_다르면_토스를_부르지_않고_주문은_결제_대기로_남는다() throws Exception {
		String orderNumber = orderNumberOf(order("confirm-amount", ITEM).andExpect(status().isCreated()));

		for (String amount : new String[] { "100", "0", "-24000", "23999", "24001", "2147483647" }) {
			confirm(orderNumber, amount).andExpect(status().isBadRequest())
					.andExpect(jsonPath("$.code").value("AMOUNT_MISMATCH"));
		}
		for (String amount : new String[] { "99999999999", "null" }) {
			confirm(orderNumber, amount).andExpect(status().isBadRequest());
		}
		assertThat(toss.confirmCalls).isEmpty();
		assertThat(jdbc.queryForObject("select status from orders", String.class)).isEqualTo("PENDING");
	}

	@Test
	void 토스에는_요청_값이_아니라_저장한_주문_금액을_보낸다() throws Exception {
		String orderNumber = orderNumberOf(order("confirm-ok", ITEM).andExpect(status().isCreated()));
		toss.confirmResult = FakeTossPaymentsClient.done("카드", TOTAL);

		confirm(orderNumber, String.valueOf(TOTAL)).andExpect(status().isOk());

		assertThat(toss.confirmCalls).hasSize(1);
		assertThat(toss.confirmCalls.get(0).amount()).isEqualTo(TOTAL);
		assertThat(toss.confirmCalls.get(0).orderId()).isEqualTo(orderNumber);
	}
}
