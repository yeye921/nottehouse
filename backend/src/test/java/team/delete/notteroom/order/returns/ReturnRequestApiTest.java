package team.delete.notteroom.order.returns;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import team.delete.notteroom.support.AdminSession;
import team.delete.notteroom.support.TestOrders;
import team.delete.notteroom.support.TestProducts;
import tools.jackson.databind.ObjectMapper;

/** 반품·교환 신청과 관리자 처리 (PAY-11, PAY-12, A-14) */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReturnRequestApiTest {

	private static final String PHONE = "01012345678";
	private static final byte[] JPEG = { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0x10, 'J', 'F', 'I', 'F' };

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
		TestProducts.option(jdbc, 12, 1, "HMX 그린", 0, false, 2);
	}

	/** 클리커 A(V0-T) 2개 + 클리커 A(그린) 1개 주문을 만들고 상태를 바꿔 둡니다. */
	private String order(String status) throws Exception {
		seq++;
		String body = mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body("return-" + seq, """
						{"productId":1,"optionId":11,"quantity":2},{"productId":1,"optionId":12,"quantity":1}""")))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		String orderNumber = json.readTree(body).path("orderNumber").asString();
		jdbc.update("update orders set status = ? where order_number = ?", status, orderNumber);
		jdbc.update("""
				insert into payment (order_id, payment_key, amount, status, method, requested_at, approved_at)
				select id, ?, total_amount, 'DONE', '카드', now(), now() from orders where order_number = ?
				""", "pk-" + orderNumber, orderNumber);
		return orderNumber;
	}

	private long itemId(String orderNumber, long optionId) {
		return jdbc.queryForObject("""
				select i.id from order_item i join orders o on o.id = i.order_id
				where o.order_number = ? and i.option_id = ?
				""", Long.class, orderNumber, optionId);
	}

	private ResultActions requestReturn(String orderNumber, String body) throws Exception {
		return mvc.perform(post("/api/orders/" + orderNumber + "/return-request").contentType(MediaType.APPLICATION_JSON)
				.content(body));
	}

	private String body(String type, String reason, String detail, String items, String photoKeys) {
		return """
				{"phone":"%s","type":"%s","reason":"%s","detail":%s,"items":[%s],"photoKeys":[%s]}
				""".formatted(PHONE, type, reason, detail == null ? "null" : "\"" + detail + "\"", items, photoKeys);
	}

	private String item(long orderItemId, int quantity) {
		return "{\"orderItemId\":%d,\"quantity\":%d}".formatted(orderItemId, quantity);
	}

	private ResultActions uploadPhoto(String orderNumber, byte[] bytes, String phone) throws Exception {
		var request = multipart("/api/orders/" + orderNumber + "/return-photos")
				.file(new MockMultipartFile("file", "photo.jpg", "image/jpeg", bytes));
		if (phone != null) {
			request.param("phone", phone);
		}
		return mvc.perform(request);
	}

	private ResultActions lookup(String orderNumber) throws Exception {
		return mvc.perform(post("/api/orders/lookup").contentType(MediaType.APPLICATION_JSON)
				.content("{\"orderNumber\":\"%s\",\"phone\":\"%s\"}".formatted(orderNumber, PHONE)));
	}

	@Test
	void 발송_완료_주문은_상품을_골라_사진과_함께_반품을_신청한다() throws Exception {
		String orderNumber = order("SHIPPED");
		long v0t = itemId(orderNumber, 11);

		lookup(orderNumber).andExpect(jsonPath("$.returnable").value(true))
				.andExpect(jsonPath("$.items[0].orderItemId").value(v0t))
				.andExpect(jsonPath("$.items[0].returnableQuantity").value(2))
				.andExpect(jsonPath("$.returns").isEmpty());

		String photoBody = uploadPhoto(orderNumber, JPEG, PHONE).andExpect(status().isCreated())
				.andReturn().getResponse().getContentAsString();
		String photoKey = json.readTree(photoBody).path("photoKey").asString();
		assertThat(photoKey).matches("\\d{4}/\\d{2}/[0-9a-f-]{36}\\.jpg");

		requestReturn(orderNumber, body("RETURN", "DEFECTIVE", "버튼이 눌리지 않아요", item(v0t, 1), "\"" + photoKey + "\""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("SHIPPED"))
				.andExpect(jsonPath("$.returnable").value(false))
				.andExpect(jsonPath("$.items[0].returnableQuantity").value(1))
				.andExpect(jsonPath("$.items[1].returnableQuantity").value(1))
				.andExpect(jsonPath("$.returns[0].type").value("RETURN"))
				.andExpect(jsonPath("$.returns[0].reason").value("DEFECTIVE"))
				.andExpect(jsonPath("$.returns[0].detail").value("버튼이 눌리지 않아요"))
				.andExpect(jsonPath("$.returns[0].status").value("REQUESTED"))
				.andExpect(jsonPath("$.returns[0].items[0].productName").value("클리커 A"))
				.andExpect(jsonPath("$.returns[0].items[0].optionName").value("HMX V0-T"))
				.andExpect(jsonPath("$.returns[0].items[0].quantity").value(1))
				.andExpect(jsonPath("$.returns[0].photoCount").value(1))
				.andExpect(jsonPath("$.returns[0].photos").doesNotExist())
				.andExpect(jsonPath("$.returns[0].requestedAt").isNotEmpty());
	}

	@Test
	void 처리_중인_신청이_있으면_새로_신청할_수_없고_끝나면_남은_상품을_다시_신청한다() throws Exception {
		AdminSession.createAdmin(jdbc, encoder);
		AdminSession admin = AdminSession.login(mvc);
		String orderNumber = order("SHIPPED");
		long v0t = itemId(orderNumber, 11);
		long green = itemId(orderNumber, 12);

		requestReturn(orderNumber, body("RETURN", "CHANGED_MIND", null, item(v0t, 2), "")).andExpect(status().isOk());
		requestReturn(orderNumber, body("RETURN", "CHANGED_MIND", null, item(green, 1), ""))
				.andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("RETURN_IN_PROGRESS"));

		long returnId = jdbc.queryForObject("select id from return_request", Long.class);
		mvc.perform(admin.apply(post("/api/admin/orders/%s/returns/%d/reject".formatted(orderNumber, returnId)))
				.contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"사용 흔적이 있어요\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.returns[0].status").value("REJECTED"))
				.andExpect(jsonPath("$.returns[0].rejectReason").value("사용 흔적이 있어요"));

		// 거절된 수량은 다시 신청할 수 있습니다.
		lookup(orderNumber).andExpect(jsonPath("$.returnable").value(true))
				.andExpect(jsonPath("$.items[0].returnableQuantity").value(2))
				.andExpect(jsonPath("$.returns[0].rejectReason").value("사용 흔적이 있어요"));
		requestReturn(orderNumber, body("EXCHANGE", "WRONG_ITEM", "V0-T로 바꿔 주세요", item(green, 1), ""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.returns.length()").value(2))
				.andExpect(jsonPath("$.returns[1].type").value("EXCHANGE"))
				.andExpect(jsonPath("$.items[1].returnableQuantity").value(0));
	}

	@Test
	void 잘못된_신청은_400이다() throws Exception {
		String orderNumber = order("SHIPPED");
		long v0t = itemId(orderNumber, 11);
		String other = order("SHIPPED");

		String[] bad = {
				body("REFUND", "DEFECTIVE", null, item(v0t, 1), ""),
				body("RETURN", "BROKEN", null, item(v0t, 1), ""),
				body("RETURN", "OTHER", null, item(v0t, 1), ""),
				body("EXCHANGE", "DEFECTIVE", "  ", item(v0t, 1), ""),
				body("RETURN", "DEFECTIVE", "가".repeat(501), item(v0t, 1), ""),
				body("RETURN", "DEFECTIVE", null, "", ""),
				body("RETURN", "DEFECTIVE", null, item(v0t, 3), ""),
				body("RETURN", "DEFECTIVE", null, item(v0t, 0), ""),
				body("RETURN", "DEFECTIVE", null, item(v0t, 1) + "," + item(v0t, 1), ""),
				body("RETURN", "DEFECTIVE", null, item(itemId(other, 11), 1), ""),
				body("RETURN", "DEFECTIVE", null, item(v0t, 1), "\"../etc/passwd\""),
				body("RETURN", "DEFECTIVE", null, item(v0t, 1),
						"\"2026/12/00000000-0000-0000-0000-000000000001.jpg\",\"2026/12/00000000-0000-0000-0000-000000000002.jpg\","
								+ "\"2026/12/00000000-0000-0000-0000-000000000003.jpg\",\"2026/12/00000000-0000-0000-0000-000000000004.jpg\""), };
		for (String body : bad) {
			requestReturn(orderNumber, body).andExpect(status().isBadRequest())
					.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		}
		assertThat(jdbc.queryForObject("select count(*) from return_request", Integer.class)).isZero();
	}

	@Test
	void 발송_전이거나_남의_주문이면_신청할_수_없다() throws Exception {
		for (String status : new String[] { "PAID", "PREPARING", "CANCEL_REQUESTED", "CANCELED" }) {
			String orderNumber = order(status);
			requestReturn(orderNumber, body("RETURN", "DEFECTIVE", null, item(itemId(orderNumber, 11), 1), ""))
					.andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ORDER_NOT_RETURNABLE"));
			uploadPhoto(orderNumber, JPEG, PHONE).andExpect(status().isConflict());
			lookup(orderNumber).andExpect(jsonPath("$.returnable").value(false))
					.andExpect(jsonPath("$.items[0].returnableQuantity").value(0));
		}
		String shipped = order("SHIPPED");
		mvc.perform(post("/api/orders/" + shipped + "/return-request").contentType(MediaType.APPLICATION_JSON)
				.content(body("RETURN", "DEFECTIVE", null, item(itemId(shipped, 11), 1), "").replace(PHONE, "01000000000")))
				.andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("ORDER_NOT_FOUND"));
		uploadPhoto(shipped, JPEG, "01000000000").andExpect(status().isNotFound());
		uploadPhoto(shipped, JPEG, null).andExpect(status().isBadRequest());
	}

	@Test
	void 사진은_형식을_내용으로_확인한다() throws Exception {
		String orderNumber = order("SHIPPED");
		uploadPhoto(orderNumber, "<svg></svg>".getBytes(), PHONE).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_IMAGE"));
	}

	@Test
	void 같은_주문에_동시에_신청해도_하나만_접수된다() throws Exception {
		String orderNumber = order("SHIPPED");
		long v0t = itemId(orderNumber, 11);
		long green = itemId(orderNumber, 12);
		ExecutorService pool = Executors.newFixedThreadPool(2);
		try {
			List<Callable<Integer>> tasks = new ArrayList<>();
			for (long id : new long[] { v0t, green }) {
				tasks.add(() -> requestReturn(orderNumber, body("RETURN", "CHANGED_MIND", null, item(id, 1), ""))
						.andReturn().getResponse().getStatus());
			}
			List<Integer> statuses = new ArrayList<>();
			for (Future<Integer> future : pool.invokeAll(tasks)) {
				statuses.add(future.get());
			}
			assertThat(statuses).containsExactlyInAnyOrder(200, 409);
		}
		finally {
			pool.shutdown();
		}
		assertThat(jdbc.queryForObject("select count(*) from return_request", Integer.class)).isEqualTo(1);
	}

	@Test
	void 관리자는_회수_접수하고_환불_금액을_적어_완료한다() throws Exception {
		AdminSession.createAdmin(jdbc, encoder);
		AdminSession admin = AdminSession.login(mvc);
		String orderNumber = order("SHIPPED");
		long v0t = itemId(orderNumber, 11);
		String photoKey = json.readTree(uploadPhoto(orderNumber, JPEG, PHONE).andReturn().getResponse()
				.getContentAsString()).path("photoKey").asString();
		requestReturn(orderNumber, body("RETURN", "CHANGED_MIND", null, item(v0t, 1), "\"" + photoKey + "\""))
				.andExpect(status().isOk());
		long returnId = jdbc.queryForObject("select id from return_request", Long.class);
		String base = "/api/admin/orders/%s/returns/%d/".formatted(orderNumber, returnId);

		mvc.perform(admin.apply(get("/api/admin/orders?returns=OPEN")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.orders.length()").value(1))
				.andExpect(jsonPath("$.orders[0].orderNumber").value(orderNumber))
				.andExpect(jsonPath("$.orders[0].openReturn.type").value("RETURN"))
				.andExpect(jsonPath("$.orders[0].openReturn.status").value("REQUESTED"))
				.andExpect(jsonPath("$.openReturnCount").value(1));
		mvc.perform(admin.apply(get("/api/admin/orders?returns=ALL"))).andExpect(status().isBadRequest());

		String detail = mvc.perform(admin.apply(get("/api/admin/orders/" + orderNumber)))
				.andExpect(jsonPath("$.items[0].orderItemId").value(v0t))
				.andExpect(jsonPath("$.returns[0].photos[0]").value("/api/admin/return-photos/" + photoKey))
				.andReturn().getResponse().getContentAsString();
		String photoUrl = json.readTree(detail).path("returns").path(0).path("photos").path(0).asString();
		mvc.perform(admin.apply(get(photoUrl))).andExpect(status().isOk())
				.andExpect(header().string("Content-Type", "image/jpeg"))
				.andExpect(header().string("Cache-Control", "no-store, private"));
		mvc.perform(get(photoUrl)).andExpect(status().isUnauthorized());
		mvc.perform(get("/images/uploads/" + photoKey)).andExpect(status().isNotFound());

		// 접수 전에는 완료를 거절당하지 않지만, 회수 접수를 두 번 할 수는 없습니다.
		mvc.perform(admin.apply(post(base + "collect"))).andExpect(status().isOk())
				.andExpect(jsonPath("$.returns[0].status").value("COLLECTING"))
				.andExpect(jsonPath("$.returns[0].collectingAt").isNotEmpty());
		mvc.perform(admin.apply(post(base + "collect"))).andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("INVALID_STATUS_CHANGE"));

		int total = jdbc.queryForObject("select total_amount from orders where order_number = ?", Integer.class,
				orderNumber);
		for (String bad : new String[] { "{}", "{\"refundAmount\":-1}", "{\"refundAmount\":" + (total + 1) + "}" }) {
			mvc.perform(admin.apply(post(base + "complete")).contentType(MediaType.APPLICATION_JSON).content(bad))
					.andExpect(status().isBadRequest());
		}
		mvc.perform(admin.apply(post(base + "complete")).contentType(MediaType.APPLICATION_JSON)
				.content("{\"refundAmount\":16000}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("SHIPPED"))
				.andExpect(jsonPath("$.returns[0].status").value("COMPLETED"))
				.andExpect(jsonPath("$.returns[0].refundAmount").value(16000))
				.andExpect(jsonPath("$.returns[0].completedAt").isNotEmpty());
		mvc.perform(admin.apply(post(base + "reject")).contentType(MediaType.APPLICATION_JSON)
				.content("{\"reason\":\"늦게 왔어요\"}"))
				.andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_STATUS_CHANGE"));
		lookup(orderNumber).andExpect(jsonPath("$.returns[0].refundAmount").value(16000))
				.andExpect(jsonPath("$.items[0].returnableQuantity").value(1));

		// 앞서 환불한 금액만큼 다음 반품의 환불 한도가 줄어듭니다.
		requestReturn(orderNumber, body("RETURN", "CHANGED_MIND", null, item(v0t, 1), "")).andExpect(status().isOk());
		long second = jdbc.queryForObject("select max(id) from return_request", Long.class);
		mvc.perform(admin.apply(post("/api/admin/orders/%s/returns/%d/complete".formatted(orderNumber, second)))
				.contentType(MediaType.APPLICATION_JSON).content("{\"refundAmount\":" + (total - 16000 + 1) + "}"))
				.andExpect(status().isBadRequest());
		mvc.perform(admin.apply(get("/api/admin/orders?returns=OPEN"))).andExpect(jsonPath("$.openReturnCount").value(1));
	}

	@Test
	void 교환은_환불_금액_없이_완료하고_다른_주문의_신청은_찾을_수_없다() throws Exception {
		AdminSession.createAdmin(jdbc, encoder);
		AdminSession admin = AdminSession.login(mvc);
		String orderNumber = order("SHIPPED");
		requestReturn(orderNumber, body("EXCHANGE", "WRONG_ITEM", "V0-T로 바꿔 주세요", item(itemId(orderNumber, 12), 1), ""))
				.andExpect(status().isOk());
		long returnId = jdbc.queryForObject("select id from return_request", Long.class);

		mvc.perform(admin.apply(post("/api/admin/orders/%s/returns/%d/collect".formatted(order("SHIPPED"), returnId))))
				.andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("RETURN_NOT_FOUND"));
		mvc.perform(admin.apply(post("/api/admin/orders/%s/returns/%d/complete".formatted(orderNumber, returnId)))
				.contentType(MediaType.APPLICATION_JSON).content("{\"refundAmount\":5000}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.returns[0].status").value("COMPLETED"))
				.andExpect(jsonPath("$.returns[0].refundAmount").value((Object) null));
		mvc.perform(admin.apply(post("/api/admin/orders/%s/returns/%d/reject".formatted(orderNumber, returnId)))
				.contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"\"}"))
				.andExpect(status().isBadRequest());
	}
}
