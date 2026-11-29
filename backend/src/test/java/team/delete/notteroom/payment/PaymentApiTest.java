package team.delete.notteroom.payment;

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

import team.delete.notteroom.support.FakeTossPaymentsClient;
import team.delete.notteroom.support.TestOrders;
import team.delete.notteroom.support.TestProducts;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PaymentApiTest {

	/** 클리커 A 19,000원 1개 + 배송비 3,000원 */
	private static final int TOTAL = 22000;

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	ObjectMapper json;

	@Autowired
	FakeTossPaymentsClient toss;

	@Autowired
	PaymentReconciler reconciler;

	String orderNumber;

	@BeforeEach
	void setUp() throws Exception {
		toss.reset();
		TestProducts.clear(jdbc);
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", true, 1);
		TestProducts.option(jdbc, 11, 1, "HMX V0-T", 0, false, 1);
		String created = mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body("pay-key", """
						{"productId":1,"optionId":11,"quantity":1}
						""")))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		orderNumber = json.readTree(created).path("orderNumber").asString();
	}

	private ResultActions confirm(String paymentKey, int amount) throws Exception {
		return mvc.perform(post("/api/payments/confirm").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"paymentKey":"%s","orderNumber":"%s","amount":%d}
						""".formatted(paymentKey, orderNumber, amount)));
	}

	private String orderStatus() {
		return jdbc.queryForObject("select status from orders where order_number = ?", String.class, orderNumber);
	}

	private Map<String, Object> payment() {
		return jdbc.queryForMap("""
				select p.* from payment p join orders o on o.id = p.order_id where o.order_number = ?
				""", orderNumber);
	}

	/** 승인을 요청한 지 오래된 것처럼 만듭니다. */
	private void makeRequestOld() {
		jdbc.update("update payment set requested_at = now() - interval '10 minutes'");
	}

	@Test
	void 승인되면_결제_완료가_되고_결제_정보를_저장한다() throws Exception {
		toss.confirmResult = FakeTossPaymentsClient.done("간편결제", TOTAL);

		confirm("pk-1", TOTAL)
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.orderNumber").value(orderNumber))
				.andExpect(jsonPath("$.status").value("PAID"))
				.andExpect(jsonPath("$.orderName").value("클리커 A"))
				.andExpect(jsonPath("$.totalAmount").value(TOTAL))
				.andExpect(jsonPath("$.paymentMethod").value("간편결제"))
				.andExpect(jsonPath("$.approvedAt").value("2026-12-11T14:30:00+09:00"))
				.andExpect(jsonPath("$.madeToOrder").value(true));

		assertThat(orderStatus()).isEqualTo("PAID");
		assertThat(payment().get("status")).isEqualTo("DONE");
		assertThat(payment().get("payment_key")).isEqualTo("pk-1");
		assertThat(payment().get("raw_response")).isEqualTo("{\"status\":\"DONE\"}");
		// 토스에는 저장해 둔 주문 금액과, 주문마다 정해지는 중복 방지 키를 보냅니다.
		assertThat(toss.confirmCalls).containsExactly(
				new FakeTossPaymentsClient.ConfirmCall("pk-1", orderNumber, TOTAL, "confirm-" + orderNumber));
	}

	@Test
	void 금액이_다르면_토스를_부르지_않고_주문은_결제_대기로_둔다() throws Exception {
		confirm("pk-1", 100)
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("AMOUNT_MISMATCH"));

		assertThat(toss.confirmCalls).isEmpty();
		assertThat(orderStatus()).isEqualTo("PENDING");
		// 정상 금액으로 다시 오면 승인됩니다.
		confirm("pk-1", TOTAL).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAID"));
	}

	@Test
	void 없는_주문은_404다() throws Exception {
		orderNumber = "NR000000NOTFOUND";
		confirm("pk-1", TOTAL).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("ORDER_NOT_FOUND"));
	}

	@Test
	void 값이_빠지면_400이다() throws Exception {
		mvc.perform(post("/api/payments/confirm").contentType(MediaType.APPLICATION_JSON)
				.content("{\"orderNumber\":\"" + orderNumber + "\"}"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		assertThat(toss.confirmCalls).isEmpty();
	}

	@Test
	void 결제_완료_후_같은_결제_키로_다시_부르면_토스를_다시_부르지_않고_같은_내용을_준다() throws Exception {
		String first = confirm("pk-1", TOTAL).andExpect(status().isOk()).andReturn().getResponse()
				.getContentAsString();
		String second = confirm("pk-1", TOTAL).andExpect(status().isOk()).andReturn().getResponse()
				.getContentAsString();

		assertThat(second).isEqualTo(first);
		assertThat(toss.confirmCalls).hasSize(1);
		assertThat(toss.lookupCalls.get()).isZero();
	}

	@Test
	void 결제_완료된_주문을_다른_결제_키로_부르면_409다() throws Exception {
		confirm("pk-1", TOTAL).andExpect(status().isOk());

		confirm("pk-2", TOTAL).andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("ORDER_NOT_PAYABLE"));
		assertThat(toss.confirmCalls).hasSize(1);
	}

	@Test
	void 같은_주문의_승인_요청이_동시에_와도_토스는_한_번만_부른다() throws Exception {
		toss.confirmDelayMillis = 300;
		ExecutorService pool = Executors.newFixedThreadPool(8);
		List<String> bodies = new ArrayList<>();
		try {
			List<Callable<String>> calls = new ArrayList<>();
			for (int i = 0; i < 8; i++) {
				calls.add(() -> confirm("pk-1", TOTAL).andExpect(status().isOk()).andReturn().getResponse()
						.getContentAsString());
			}
			for (Future<String> future : pool.invokeAll(calls)) {
				bodies.add(future.get());
			}
		}
		finally {
			pool.shutdownNow();
		}

		assertThat(toss.confirmCalls).hasSize(1);
		// 통과한 하나는 결제 완료, 나머지는 "확인 중"으로 답합니다.
		assertThat(bodies).filteredOn(body -> body.contains("\"status\":\"PAID\"")).hasSize(1);
		assertThat(bodies).filteredOn(body -> body.contains("\"status\":\"CONFIRMING\"")).hasSize(7);
		assertThat(orderStatus()).isEqualTo("PAID");
		// 화면이 다시 보내면 확정된 결과를 받습니다.
		confirm("pk-1", TOTAL).andExpect(jsonPath("$.status").value("PAID"));
	}

	@Test
	void 토스가_거절하면_결제_실패가_되고_다시_불러도_같은_사유를_준다() throws Exception {
		toss.confirmResult = FakeTossPaymentsClient.rejected(403, "REJECT_CARD_COMPANY", "결제 승인이 거절되었습니다.");

		confirm("pk-1", TOTAL)
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("PAYMENT_FAILED"))
				.andExpect(jsonPath("$.message").value("결제 승인이 거절되었습니다."));

		assertThat(orderStatus()).isEqualTo("FAILED");
		assertThat(payment().get("status")).isEqualTo("FAILED");
		assertThat(payment().get("failure_code")).isEqualTo("REJECT_CARD_COMPANY");

		confirm("pk-1", TOTAL)
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("PAYMENT_FAILED"))
				.andExpect(jsonPath("$.message").value("결제 승인이 거절되었습니다."));
		assertThat(toss.confirmCalls).hasSize(1);
	}

	@Test
	void 응답을_받지_못하면_확인_중으로_두고_나중에_조회로_결제_완료를_확정한다() throws Exception {
		toss.confirmResult = new TossPaymentsClient.Unknown("timeout");

		confirm("pk-1", TOTAL)
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CONFIRMING"))
				.andExpect(jsonPath("$.paymentMethod").value((Object) null))
				.andExpect(jsonPath("$.approvedAt").value((Object) null));
		assertThat(orderStatus()).isEqualTo("CONFIRMING");

		// 승인 요청 직후에는 아직 응답을 기다리는 중일 수 있어 조회하지 않습니다.
		confirm("pk-1", TOTAL).andExpect(jsonPath("$.status").value("CONFIRMING"));
		assertThat(toss.lookupCalls.get()).isZero();

		makeRequestOld();
		toss.lookupResult = FakeTossPaymentsClient.done("카드", TOTAL);
		confirm("pk-1", TOTAL)
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("PAID"))
				.andExpect(jsonPath("$.paymentMethod").value("카드"));
		assertThat(orderStatus()).isEqualTo("PAID");
		assertThat(toss.confirmCalls).hasSize(1);
	}

	@Test
	void 조회해_보니_승인_요청이_닿지_않았으면_같은_키로_다시_승인을_요청한다() throws Exception {
		toss.confirmResult = new TossPaymentsClient.Unknown("timeout");
		confirm("pk-1", TOTAL).andExpect(jsonPath("$.status").value("CONFIRMING"));

		makeRequestOld();
		toss.lookupResult = FakeTossPaymentsClient.status("IN_PROGRESS");
		toss.confirmResult = FakeTossPaymentsClient.done("카드", TOTAL);
		confirm("pk-1", TOTAL).andExpect(jsonPath("$.status").value("PAID"));

		assertThat(toss.confirmCalls).hasSize(2);
		assertThat(toss.confirmCalls.get(1).idempotencyKey()).isEqualTo(toss.confirmCalls.get(0).idempotencyKey());
	}

	@Test
	void 조회해_보니_만료된_결제면_결제_실패로_확정한다() throws Exception {
		toss.confirmResult = new TossPaymentsClient.Unknown("timeout");
		confirm("pk-1", TOTAL).andExpect(jsonPath("$.status").value("CONFIRMING"));

		makeRequestOld();
		toss.lookupResult = FakeTossPaymentsClient.status("EXPIRED");
		confirm("pk-1", TOTAL).andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("PAYMENT_FAILED"));
		assertThat(orderStatus()).isEqualTo("FAILED");
	}

	@Test
	void 이미_처리된_결제라는_답을_받으면_조회로_확인해_결제_완료로_만든다() throws Exception {
		toss.confirmResult = FakeTossPaymentsClient.rejected(400, "ALREADY_PROCESSED_PAYMENT", "이미 처리된 결제 입니다.");
		toss.lookupResult = FakeTossPaymentsClient.done("카드", TOTAL);

		confirm("pk-1", TOTAL).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAID"));
		assertThat(orderStatus()).isEqualTo("PAID");
	}

	@Test
	void 승인_직전에_품절이면_토스를_부르지_않고_결제_실패로_바꾼다() throws Exception {
		jdbc.update("update product_option set sold_out = true where id = 11");

		confirm("pk-1", TOTAL)
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("ITEM_UNAVAILABLE"));

		assertThat(toss.confirmCalls).isEmpty();
		assertThat(orderStatus()).isEqualTo("FAILED");
	}

	@Test
	void 주기_작업이_확인_중인_주문을_확정한다() throws Exception {
		toss.confirmResult = new TossPaymentsClient.Unknown("timeout");
		confirm("pk-1", TOTAL).andExpect(jsonPath("$.status").value("CONFIRMING"));
		toss.lookupResult = FakeTossPaymentsClient.done("카드", TOTAL);

		// 방금 요청한 것은 건드리지 않습니다.
		reconciler.reconcile();
		assertThat(orderStatus()).isEqualTo("CONFIRMING");

		makeRequestOld();
		reconciler.reconcile();
		assertThat(orderStatus()).isEqualTo("PAID");
		assertThat(payment().get("method")).isEqualTo("카드");
	}
}
