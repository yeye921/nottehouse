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
 * 점검 1 재현: 상품 금액 합계가 int 범위를 넘으면 작은 금액으로 주문이 만들어집니다.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OrderAmountOverflowTest {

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
	 * 상품 금액 합계를 int 로 더해, 합계가 21억을 넘으면 값이 한 바퀴 돌아 작은 금액이 됩니다.
	 * 관리자 화면이 허용하는 최대 가격(1,000만 원 + 옵션 추가금 100만 원)으로 상품 40개를 만들면
	 * 실제 합계 약 42억 9천만 원의 주문이 10,000원으로 만들어지는지 확인합니다.
	 * 기대 동작: 주문을 만들지 않거나 실제 합계로 계산해야 합니다.
	 */
	@Test
	void 상품_금액_합계가_int_범위를_넘으면_작은_금액으로_주문이_만들어지지_않아야_한다() throws Exception {
		TestProducts.clear(jdbc);
		StringBuilder items = new StringBuilder();
		// 39개 × (1,000만 + 100만) × 10개 = 42억 9천만 원
		for (int i = 1; i <= 39; i++) {
			TestProducts.product(jdbc, 100 + i, "고가 상품 " + i, 10_000_000, "ON_SALE", false, i);
			TestProducts.option(jdbc, 1000 + i, 100 + i, "기본", 1_000_000, false, 1);
			items.append("{\"productId\":%d,\"optionId\":%d,\"quantity\":10},".formatted(100 + i, 1000 + i));
		}
		// 2^32 = 4,294,967,296 이 되도록 4,967,296원 + 1만 원짜리 하나를 더합니다.
		TestProducts.product(jdbc, 200, "맞춤 상품", 4_977_296, "ON_SALE", false, 40);
		TestProducts.option(jdbc, 2000, 200, "기본", 0, false, 1);
		items.append("{\"productId\":200,\"optionId\":2000,\"quantity\":1}");
		long realItemsAmount = 39L * 11_000_000 * 10 + 4_977_296;
		assertThat(realItemsAmount).isGreaterThan(Integer.MAX_VALUE);

		ResultActions result = order("overflow", items.toString());
		String body = result.andReturn().getResponse().getContentAsString();
		int status = result.andReturn().getResponse().getStatus();

		// 지금 코드: 201 과 함께 itemsAmount 10,000원이 나오면 이 줄에서 실패합니다.
		assertThat(status).as("응답: %s", body).isBetween(400, 499);
		assertThat(orderCount()).isZero();
	}
}
