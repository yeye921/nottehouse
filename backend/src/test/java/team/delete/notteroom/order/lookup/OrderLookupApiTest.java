package team.delete.notteroom.order.lookup;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import team.delete.notteroom.support.AdminSession;
import team.delete.notteroom.support.TestOrders;
import team.delete.notteroom.support.TestProducts;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OrderLookupApiTest {

	private static final String PHONE = "01012345678";

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	PasswordEncoder encoder;

	@Autowired
	ObjectMapper json;

	int seq;

	@BeforeEach
	void setUp() {
		TestProducts.clear(jdbc);
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", true, 1);
		TestProducts.option(jdbc, 11, 1, "HMX V0-T", 0, false, 1);
		TestProducts.image(jdbc, 1, "/images/uploads/clicker-a.jpg", "MAIN", 1);
	}

	/** 주문을 만들고 상태를 바꿔 둡니다. 받는 사람 번호는 주문자와 다르게 둡니다. */
	private String order(String status) throws Exception {
		seq++;
		String body = mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body("lookup-" + seq, "{\"productId\":1,\"optionId\":11,\"quantity\":2}")))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		String orderNumber = json.readTree(body).path("orderNumber").asString();
		jdbc.update("update orders set status = ?, recipient_phone = '01098765432' where order_number = ?", status,
				orderNumber);
		if (!status.equals("PENDING") && !status.equals("CONFIRMING") && !status.equals("FAILED")) {
			jdbc.update("""
					insert into payment (order_id, payment_key, amount, status, method, requested_at, approved_at)
					select id, ?, total_amount, 'DONE', '간편결제', now(), now() from orders where order_number = ?
					""", "pk-" + orderNumber, orderNumber);
		}
		return orderNumber;
	}

	private ResultActions lookup(String orderNumber, String phone) throws Exception {
		return mvc.perform(post("/api/orders/lookup").contentType(MediaType.APPLICATION_JSON)
				.content("{\"orderNumber\":\"%s\",\"phone\":\"%s\"}".formatted(orderNumber, phone)));
	}

	private ResultActions cancel(String orderNumber, String reason) throws Exception {
		return mvc.perform(post("/api/orders/" + orderNumber + "/cancel-request").contentType(MediaType.APPLICATION_JSON)
				.content("{\"phone\":\"%s\",\"reason\":\"%s\"}".formatted(PHONE, reason)));
	}

	private String statusOf(String orderNumber) {
		return jdbc.queryForObject("select status from orders where order_number = ?", String.class, orderNumber);
	}

	@Test
	void 주문번호와_주문자_휴대폰으로_조회한다() throws Exception {
		String orderNumber = order("PREPARING");
		jdbc.update("update orders set courier = 'CJ_LOGISTICS', tracking_number = '123' where order_number = ?",
				orderNumber);

		lookup(orderNumber.toLowerCase(), "010-1234-5678")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.orderNumber").value(orderNumber))
				.andExpect(jsonPath("$.status").value("PREPARING"))
				.andExpect(jsonPath("$.items[0].productName").value("클리커 A"))
				.andExpect(jsonPath("$.items[0].lineAmount").value(38000))
				.andExpect(jsonPath("$.items[0].thumbnailUrl").value("/images/uploads/clicker-a.jpg"))
				.andExpect(jsonPath("$.totalAmount").value(41000))
				.andExpect(jsonPath("$.paymentMethod").value("간편결제"))
				.andExpect(jsonPath("$.shipping.recipientPhone").value("010-****-5432"))
				.andExpect(jsonPath("$.shipping.address1").value("서울 강남구 테헤란로 123"))
				.andExpect(jsonPath("$.courier").value("CJ_LOGISTICS"))
				.andExpect(jsonPath("$.trackingNumber").value("123"))
				.andExpect(jsonPath("$.cancelable").value(true))
				.andExpect(jsonPath("$.cancelReason").value((Object) null));
	}

	@Test
	void 번호가_틀리거나_받는_사람_번호거나_결제가_끝나지_않았으면_같은_404다() throws Exception {
		String paid = order("PAID");
		lookup(paid, "01000000000").andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("ORDER_NOT_FOUND"))
				.andExpect(jsonPath("$.message").value("주문번호와 휴대폰 번호를 확인해 주세요."));
		lookup(paid, "01098765432").andExpect(status().isNotFound());
		lookup("NR000000NOTFOUND", PHONE).andExpect(status().isNotFound())
				.andExpect(jsonPath("$.message").value("주문번호와 휴대폰 번호를 확인해 주세요."));
		for (String hidden : new String[] { "PENDING", "CONFIRMING", "FAILED" }) {
			lookup(order(hidden), PHONE).andExpect(status().isNotFound());
		}
		lookup("", PHONE).andExpect(status().isBadRequest());
	}

	@Test
	void 결제_완료_주문은_사유를_골라_취소를_신청하고_두_번_보내도_처음_신청이_남는다() throws Exception {
		String orderNumber = order("PAID");

		cancel(orderNumber, "WRONG_OPTION")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CANCEL_REQUESTED"))
				.andExpect(jsonPath("$.cancelReason").value("WRONG_OPTION"))
				.andExpect(jsonPath("$.cancelRequestedAt").isNotEmpty())
				.andExpect(jsonPath("$.cancelable").value(false));

		cancel(orderNumber, "CHANGED_MIND").andExpect(status().isOk())
				.andExpect(jsonPath("$.cancelReason").value("WRONG_OPTION"));
		assertThat(jdbc.queryForObject("select cancel_requested_from from orders where order_number = ?", String.class,
				orderNumber)).isEqualTo("PAID");
	}

	@Test
	void 기타를_고르면_직접_쓴_사유가_필수이고_다른_사유에서는_버린다() throws Exception {
		String other = order("PAID");
		for (String detail : new String[] { "", "   ", "가".repeat(101) }) {
			mvc.perform(post("/api/orders/" + other + "/cancel-request").contentType(MediaType.APPLICATION_JSON)
					.content("{\"phone\":\"%s\",\"reason\":\"OTHER\",\"reasonDetail\":\"%s\"}".formatted(PHONE, detail)))
					.andExpect(status().isBadRequest());
		}
		cancel(other, "OTHER").andExpect(status().isBadRequest());
		assertThat(statusOf(other)).isEqualTo("PAID");

		mvc.perform(post("/api/orders/" + other + "/cancel-request").contentType(MediaType.APPLICATION_JSON)
				.content("{\"phone\":\"%s\",\"reason\":\"OTHER\",\"reasonDetail\":\" 선물할 날짜가 바뀌었어요 \"}".formatted(PHONE)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.cancelReason").value("OTHER"))
				.andExpect(jsonPath("$.cancelReasonDetail").value("선물할 날짜가 바뀌었어요"));

		String changedMind = order("PAID");
		mvc.perform(post("/api/orders/" + changedMind + "/cancel-request").contentType(MediaType.APPLICATION_JSON)
				.content("{\"phone\":\"%s\",\"reason\":\"CHANGED_MIND\",\"reasonDetail\":\"무시됨\"}".formatted(PHONE)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.cancelReasonDetail").value((Object) null));
	}

	@Test
	void 발송했거나_취소된_주문은_신청할_수_없다() throws Exception {
		for (String status : new String[] { "SHIPPED", "CANCELED" }) {
			String orderNumber = order(status);
			cancel(orderNumber, "CHANGED_MIND").andExpect(status().isConflict())
					.andExpect(jsonPath("$.code").value("ORDER_NOT_CANCELABLE"));
			assertThat(statusOf(orderNumber)).isEqualTo(status);
		}
	}

	@Test
	void 사유가_틀리거나_번호가_틀리면_신청되지_않는다() throws Exception {
		String orderNumber = order("PAID");
		cancel(orderNumber, "NO_REASON").andExpect(status().isBadRequest());
		mvc.perform(post("/api/orders/" + orderNumber + "/cancel-request").contentType(MediaType.APPLICATION_JSON)
				.content("{\"phone\":\"01000000000\",\"reason\":\"OTHER\"}"))
				.andExpect(status().isNotFound());
		assertThat(statusOf(orderNumber)).isEqualTo("PAID");
	}

	@Test
	void 관리자가_승인하면_주문_취소가_되고_거절하면_신청_전_상태로_돌아간다() throws Exception {
		AdminSession.createAdmin(jdbc, encoder);
		AdminSession admin = AdminSession.login(mvc);

		String approved = order("PREPARING");
		cancel(approved, "CHANGED_MIND").andExpect(status().isOk());
		// 취소 요청 중에는 발송 완료로 바꿀 수 없습니다. (A-09)
		mvc.perform(admin.apply(patch("/api/admin/orders/" + approved)).contentType(MediaType.APPLICATION_JSON)
				.content("{\"status\":\"SHIPPED\",\"courier\":\"CJ_LOGISTICS\",\"trackingNumber\":\"1\"}"))
				.andExpect(status().isConflict());
		mvc.perform(admin.apply(post("/api/admin/orders/" + approved + "/cancel-approve")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CANCELED"))
				.andExpect(jsonPath("$.cancelReason").value("CHANGED_MIND"))
				.andExpect(jsonPath("$.canceledAt").isNotEmpty());
		lookup(approved, PHONE).andExpect(jsonPath("$.status").value("CANCELED"));
		mvc.perform(admin.apply(post("/api/admin/orders/" + approved + "/cancel-approve")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("INVALID_STATUS_CHANGE"));

		String rejected = order("PREPARING");
		cancel(rejected, "WRONG_OPTION").andExpect(status().isOk());
		mvc.perform(admin.apply(post("/api/admin/orders/" + rejected + "/cancel-reject")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("PREPARING"))
				.andExpect(jsonPath("$.cancelReason").value((Object) null));
		// 거절한 뒤에는 고객이 다시 신청할 수 있습니다.
		cancel(rejected, "WRONG_SHIPPING_INFO").andExpect(jsonPath("$.status").value("CANCEL_REQUESTED"));

		mvc.perform(admin.apply(post("/api/admin/orders/" + order("PAID") + "/cancel-reject")))
				.andExpect(status().isConflict());
	}

	@Test
	void 받는_사람_번호_가리기() {
		assertThat(OrderLookupService.maskPhone("01012345678")).isEqualTo("010-****-5678");
		assertThat(OrderLookupService.maskPhone("0111234567")).isEqualTo("011-***-4567");
	}
}
