package team.delete.notteroom.order.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
class AdminOrderApiTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	PasswordEncoder encoder;

	@Autowired
	ObjectMapper json;

	AdminSession admin;
	int seq;

	@BeforeEach
	void setUp() throws Exception {
		TestProducts.clear(jdbc);
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", true, 1);
		TestProducts.option(jdbc, 11, 1, "HMX V0-T", 0, false, 1);
		AdminSession.createAdmin(jdbc, encoder);
		admin = AdminSession.login(mvc);
	}

	/** 주문을 만들고 상태를 바꿔 둡니다. 결제 완료 이후 상태면 승인된 결제 기록도 넣습니다. */
	private String order(String status) throws Exception {
		seq++;
		String body = mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body("admin-order-" + seq, "{\"productId\":1,\"optionId\":11,\"quantity\":2}")))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		String orderNumber = json.readTree(body).path("orderNumber").asString();
		jdbc.update("update orders set status = ? where order_number = ?", status, orderNumber);
		if (!status.equals("PENDING") && !status.equals("FAILED") && !status.equals("CONFIRMING")) {
			jdbc.update("""
					insert into payment (order_id, payment_key, amount, status, method, requested_at, approved_at)
					select id, ?, total_amount, 'DONE', '카드', now(), now() from orders where order_number = ?
					""", "pk-" + orderNumber, orderNumber);
		}
		return orderNumber;
	}

	private ResultActions change(String orderNumber, String body) throws Exception {
		return mvc.perform(admin.apply(patch("/api/admin/orders/" + orderNumber))
				.contentType(MediaType.APPLICATION_JSON).content(body));
	}

	private String statusOf(String orderNumber) {
		return jdbc.queryForObject("select status from orders where order_number = ?", String.class, orderNumber);
	}

	@Test
	void 목록은_결제_완료_이후_주문만_최신순으로_보여주고_상태별_수를_준다() throws Exception {
		order("PENDING");
		order("FAILED");
		String confirming = order("CONFIRMING");
		String paid = order("PAID");
		String shipped = order("SHIPPED");

		mvc.perform(admin.apply(get("/api/admin/orders")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.orders.length()").value(2))
				.andExpect(jsonPath("$.orders[0].orderNumber").value(shipped))
				.andExpect(jsonPath("$.orders[1].orderNumber").value(paid))
				.andExpect(jsonPath("$.orders[1].ordererName").value("김예원"))
				.andExpect(jsonPath("$.orders[1].orderName").value("클리커 A"))
				.andExpect(jsonPath("$.orders[1].totalAmount").value(41000))
				.andExpect(jsonPath("$.orders[1].orderedAt").value(org.hamcrest.Matchers.endsWith("+09:00")))
				.andExpect(jsonPath("$.totalCount").value(2))
				.andExpect(jsonPath("$.counts.PAID").value(1))
				.andExpect(jsonPath("$.counts.SHIPPED").value(1))
				.andExpect(jsonPath("$.counts.CONFIRMING").value(1))
				.andExpect(jsonPath("$.counts.CANCEL_REQUESTED").value(0));

		mvc.perform(admin.apply(get("/api/admin/orders").param("status", "CONFIRMING")))
				.andExpect(jsonPath("$.orders.length()").value(1))
				.andExpect(jsonPath("$.orders[0].orderNumber").value(confirming));
		mvc.perform(admin.apply(get("/api/admin/orders").param("status", "PENDING")))
				.andExpect(status().isBadRequest());
	}

	@Test
	void 주문번호_일부로_찾고_20개씩_나눈다() throws Exception {
		String target = order("PAID");
		for (int i = 0; i < 21; i++) {
			order("PREPARING");
		}

		mvc.perform(admin.apply(get("/api/admin/orders").param("q", target.substring(8).toLowerCase())))
				.andExpect(jsonPath("$.orders.length()").value(1))
				.andExpect(jsonPath("$.orders[0].orderNumber").value(target));

		mvc.perform(admin.apply(get("/api/admin/orders")))
				.andExpect(jsonPath("$.orders.length()").value(20))
				.andExpect(jsonPath("$.totalPages").value(2))
				.andExpect(jsonPath("$.totalCount").value(22));
		mvc.perform(admin.apply(get("/api/admin/orders").param("page", "2")))
				.andExpect(jsonPath("$.page").value(2))
				.andExpect(jsonPath("$.orders.length()").value(2))
				.andExpect(jsonPath("$.orders[1].orderNumber").value(target));
		mvc.perform(admin.apply(get("/api/admin/orders").param("page", "9")))
				.andExpect(jsonPath("$.orders.length()").value(0));
	}

	@Test
	void 상세는_주문_시점의_상품과_배송지와_결제_정보를_준다() throws Exception {
		String orderNumber = order("PAID");

		mvc.perform(admin.apply(get("/api/admin/orders/" + orderNumber)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("PAID"))
				.andExpect(jsonPath("$.orderer.phone").value("01012345678"))
				.andExpect(jsonPath("$.shipping.address2").value("4층 401호"))
				.andExpect(jsonPath("$.shipping.memo").value("문 앞"))
				.andExpect(jsonPath("$.items[0].optionName").value("HMX V0-T"))
				.andExpect(jsonPath("$.items[0].quantity").value(2))
				.andExpect(jsonPath("$.items[0].lineAmount").value(38000))
				.andExpect(jsonPath("$.shippingFee").value(3000))
				.andExpect(jsonPath("$.totalAmount").value(41000))
				.andExpect(jsonPath("$.payment.method").value("카드"))
				.andExpect(jsonPath("$.payment.paymentKey").value("pk-" + orderNumber))
				.andExpect(jsonPath("$.courier").value((Object) null))
				.andExpect(jsonPath("$.shippedAt").value((Object) null));

		mvc.perform(admin.apply(get("/api/admin/orders/NR000000NOTFOUND")))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("ORDER_NOT_FOUND"));
	}

	@Test
	void 결제_완료에서_준비_중을_거쳐_송장과_함께_발송_완료로_바꾼다() throws Exception {
		String orderNumber = order("PAID");

		change(orderNumber, "{\"status\":\"PREPARING\"}")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("PREPARING"));

		change(orderNumber, "{\"status\":\"SHIPPED\",\"courier\":\"CJ_LOGISTICS\",\"trackingNumber\":\" 1234-5678-9012 \"}")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("SHIPPED"))
				.andExpect(jsonPath("$.courier").value("CJ_LOGISTICS"))
				.andExpect(jsonPath("$.trackingNumber").value("1234-5678-9012"))
				.andExpect(jsonPath("$.shippedAt").isNotEmpty());

		// 발송 후에도 송장 오타는 고칠 수 있습니다.
		change(orderNumber, "{\"courier\":\"HANJIN\",\"trackingNumber\":\"999\"}")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("SHIPPED"))
				.andExpect(jsonPath("$.courier").value("HANJIN"));
	}

	@Test
	void 송장_없이는_발송_완료로_바꿀_수_없다() throws Exception {
		String orderNumber = order("PREPARING");

		change(orderNumber, "{\"status\":\"SHIPPED\"}")
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("TRACKING_REQUIRED"));

		change(orderNumber, "{\"courier\":\"EPOST\",\"trackingNumber\":\"6070123456789\"}").andExpect(status().isOk());
		change(orderNumber, "{\"status\":\"SHIPPED\"}").andExpect(status().isOk());
	}

	@Test
	void 한_단계_되돌리기는_되고_건너뛰기는_안_된다() throws Exception {
		String orderNumber = order("PAID");

		change(orderNumber, "{\"status\":\"SHIPPED\",\"courier\":\"LOTTE\",\"trackingNumber\":\"1\"}")
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("INVALID_STATUS_CHANGE"));
		// 상태를 못 바꾸면 함께 보낸 송장도 저장되지 않습니다.
		assertThat(jdbc.queryForObject("select tracking_number from orders where order_number = ?", String.class,
				orderNumber)).isNull();

		change(orderNumber, "{\"status\":\"PREPARING\"}").andExpect(status().isOk());
		change(orderNumber, "{\"status\":\"PAID\"}").andExpect(status().isOk());
		assertThat(statusOf(orderNumber)).isEqualTo("PAID");

		String shipped = order("SHIPPED");
		jdbc.update("update orders set shipped_at = now(), courier = 'LOGEN', tracking_number = '1' where order_number = ?",
				shipped);
		change(shipped, "{\"status\":\"PREPARING\"}")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.shippedAt").value((Object) null));
	}

	@Test
	void 결제가_끝나지_않았거나_취소된_주문은_바꿀_수_없다() throws Exception {
		for (String status : new String[] { "PENDING", "CONFIRMING", "FAILED", "CANCEL_REQUESTED", "CANCELED" }) {
			String orderNumber = order(status);
			change(orderNumber, "{\"status\":\"PREPARING\"}")
					.andExpect(status().isConflict())
					.andExpect(jsonPath("$.code").value("INVALID_STATUS_CHANGE"));
			change(orderNumber, "{\"courier\":\"CJ_LOGISTICS\",\"trackingNumber\":\"1\"}")
					.andExpect(status().isConflict());
			assertThat(statusOf(orderNumber)).isEqualTo(status);
		}
	}

	@Test
	void 값이_틀리면_400이다() throws Exception {
		String orderNumber = order("PAID");
		for (String body : new String[] { "{}", "{\"status\":\"CANCELED\"}", "{\"status\":\"PENDING\"}",
				"{\"courier\":\"DHL\",\"trackingNumber\":\"1\"}", "{\"courier\":\"CJ_LOGISTICS\"}",
				"{\"courier\":\"CJ_LOGISTICS\",\"trackingNumber\":\"한글송장\"}",
				"{\"courier\":\"CJ_LOGISTICS\",\"trackingNumber\":\"" + "1".repeat(31) + "\"}" }) {
			change(orderNumber, body).andExpect(status().isBadRequest())
					.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		}
	}

	@Test
	void 로그인하지_않으면_볼_수_없다() throws Exception {
		mvc.perform(get("/api/admin/orders")).andExpect(status().isUnauthorized());
	}
}
