package com.nottehouse.verification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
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
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import com.nottehouse.support.FakeTossPaymentsClient;
import com.nottehouse.support.TestOrders;
import com.nottehouse.support.TestProducts;
import tools.jackson.databind.ObjectMapper;

/**
 * 점검 2. 중복 주문·중복 승인.
 * 같은 주문·같은 결제 키로 승인 요청이 여러 번 또는 동시에 오는 경우(결제 버튼 연타, 뒤로 가기 후 재결제)를 확인합니다.
 * 같은 결제 키로 8건이 동시에 오는 경우는 PaymentApiTest 가 이미 확인합니다.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DuplicatePaymentTest {

	/** 19,000원 1개 + 배송비 3,000원 */
	private static final int TOTAL = 22000;
	private static final String ITEM = "{\"productId\":1,\"optionId\":11,\"quantity\":1}";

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
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", false, 1);
		TestProducts.option(jdbc, 11, 1, "기본", 0, false, 1);
	}

	private ResultActions order(String key) throws Exception {
		return mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body(key, ITEM)));
	}

	private String newOrder(String key) throws Exception {
		return json.readTree(order(key).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString())
				.path("orderNumber").asString();
	}

	private ResultActions confirm(String orderNumber, String paymentKey) throws Exception {
		return mvc.perform(post("/api/payments/confirm").contentType(MediaType.APPLICATION_JSON)
				.content("{\"paymentKey\":\"%s\",\"orderNumber\":\"%s\",\"amount\":%d}".formatted(paymentKey,
						orderNumber, TOTAL)));
	}

	private String statusOf(String orderNumber) {
		return jdbc.queryForObject("select status from orders where order_number = ?", String.class, orderNumber);
	}

	private int paymentCount() {
		return jdbc.queryForObject("select count(*) from payment", Integer.class);
	}

	/** 요청을 동시에 보내고 응답을 모읍니다. */
	private List<MvcResult> concurrently(List<Callable<MvcResult>> calls) throws Exception {
		ExecutorService pool = Executors.newFixedThreadPool(calls.size());
		List<MvcResult> results = new ArrayList<>();
		try {
			for (Future<MvcResult> future : pool.invokeAll(calls)) {
				results.add(future.get());
			}
		}
		finally {
			pool.shutdownNow();
		}
		return results;
	}

	@Test
	void 같은_주문에_다른_결제_키로_승인이_동시에_와도_토스는_한_번만_부르고_결제는_하나다() throws Exception {
		String orderNumber = newOrder("two-keys");
		toss.confirmDelayMillis = 300;

		List<Callable<MvcResult>> calls = new ArrayList<>();
		for (int i = 0; i < 6; i++) {
			String paymentKey = "pk-" + i;
			calls.add(() -> confirm(orderNumber, paymentKey).andReturn());
		}
		List<MvcResult> results = concurrently(calls);

		assertThat(toss.confirmCalls).hasSize(1);
		assertThat(paymentCount()).isEqualTo(1);
		assertThat(statusOf(orderNumber)).isEqualTo("PAID");
		// 통과한 하나만 200 이고, 다른 결제 키로 온 나머지는 결제할 수 없다는 409 입니다.
		assertThat(results).filteredOn(r -> r.getResponse().getStatus() == 200).hasSize(1);
		assertThat(results).filteredOn(r -> r.getResponse().getStatus() == 409).hasSize(5);
	}

	@Test
	void 결제_버튼을_연타해_같은_키로_주문_생성이_여러_번_와도_주문은_하나다() throws Exception {
		List<Callable<MvcResult>> calls = new ArrayList<>();
		for (int i = 0; i < 8; i++) {
			calls.add(() -> order("double-click").andReturn());
		}
		List<MvcResult> results = concurrently(calls);

		assertThat(jdbc.queryForObject("select count(*) from orders", Integer.class)).isEqualTo(1);
		assertThat(results).extracting(r -> r.getResponse().getStatus()).containsOnly(200, 201);
		List<String> orderNumbers = new ArrayList<>();
		for (MvcResult result : results) {
			orderNumbers.add(json.readTree(result.getResponse().getContentAsString()).path("orderNumber").asString());
		}
		assertThat(orderNumbers).containsOnly(orderNumbers.get(0));
	}

	@Test
	void 결제_완료_후_뒤로_가기로_같은_주문서에서_다시_결제해도_두_번_승인되지_않는다() throws Exception {
		String orderNumber = newOrder("back-button");
		confirm(orderNumber, "pk-first").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAID"));

		// 주문서가 같은 idempotencyKey 로 주문 생성을 다시 부르면 새 주문 없이 같은 주문을 돌려줍니다.
		order("back-button").andExpect(status().isOk()).andExpect(jsonPath("$.orderNumber").value(orderNumber));
		// 토스 결제창에서 새 결제 키를 받아 와 다시 승인을 요청해도 받지 않습니다.
		confirm(orderNumber, "pk-second").andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("ORDER_NOT_PAYABLE"));
		// 처음 결제 키로 새로고침하면 같은 결과를 다시 줍니다.
		confirm(orderNumber, "pk-first").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAID"));

		assertThat(toss.confirmCalls).hasSize(1);
		assertThat(paymentCount()).isEqualTo(1);
		assertThat(jdbc.queryForObject("select count(*) from orders", Integer.class)).isEqualTo(1);
	}

	@Test
	void 다른_주문에_이미_쓴_결제_키로_승인하면_409이고_주문은_결제_대기로_남는다() throws Exception {
		String first = newOrder("key-a");
		String second = newOrder("key-b");
		confirm(first, "pk-shared").andExpect(status().isOk());

		confirm(second, "pk-shared").andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("ORDER_NOT_PAYABLE"));

		assertThat(toss.confirmCalls).hasSize(1);
		assertThat(statusOf(second)).isEqualTo("PENDING");
	}

	@Test
	void 결제_실패한_주문은_새_결제_키로_다시_승인되지_않는다() throws Exception {
		String orderNumber = newOrder("failed-then-retry");
		toss.confirmResult = FakeTossPaymentsClient.rejected(400, "REJECT_CARD_COMPANY", "카드사에서 거절했습니다.");
		confirm(orderNumber, "pk-fail").andExpect(status().isConflict());
		toss.confirmResult = FakeTossPaymentsClient.done("카드", TOTAL);

		confirm(orderNumber, "pk-retry").andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("ORDER_NOT_PAYABLE"));

		assertThat(toss.confirmCalls).hasSize(1);
		assertThat(statusOf(orderNumber)).isEqualTo("FAILED");
	}
}
