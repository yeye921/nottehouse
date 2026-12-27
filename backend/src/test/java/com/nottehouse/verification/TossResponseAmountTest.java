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
 * 점검 1 재현: 토스 승인 응답의 금액을 주문 금액과 대조하지 않습니다.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TossResponseAmountTest {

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

	/**
	 * 토스 승인 응답의 금액(totalAmount)을 주문 금액과 다시 대조하는지 확인합니다.
	 * 실제 토스는 요청한 금액과 결제 금액이 다르면 승인하지 않으므로, 이 경우는 토스 응답이 어긋났을 때를 대비한 이중 확인입니다.
	 * 기대 동작: 금액이 다른 승인 응답으로는 "결제 완료"가 되지 않아야 합니다.
	 */
	@Test
	void 토스_승인_응답의_금액이_주문_금액과_다르면_결제_완료로_처리하지_않아야_한다() throws Exception {
		String orderNumber = orderNumberOf(order("toss-amount", ITEM).andExpect(status().isCreated()));
		toss.confirmResult = FakeTossPaymentsClient.done("카드", 100);

		confirm(orderNumber, String.valueOf(TOTAL));

		// 지금 코드: 응답 금액을 보지 않고 PAID 로 바꿔 이 줄에서 실패합니다.
		assertThat(jdbc.queryForObject("select status from orders", String.class)).isNotEqualTo("PAID");
	}
}
