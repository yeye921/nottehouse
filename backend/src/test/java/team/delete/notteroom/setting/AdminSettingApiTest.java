package team.delete.notteroom.setting;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.AfterEach;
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

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminSettingApiTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	PasswordEncoder encoder;

	AdminSession admin;

	@BeforeEach
	void setUp() throws Exception {
		TestProducts.clear(jdbc);
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", true, 1);
		TestProducts.option(jdbc, 11, 1, "HMX V0-T", 0, false, 1);
		AdminSession.createAdmin(jdbc, encoder);
		admin = AdminSession.login(mvc);
	}

	/** 다른 테스트가 기본값(3,000원, 5만 원)을 기대하므로 되돌립니다. */
	@AfterEach
	void restore() {
		jdbc.update("update shop_setting set shipping_fee = 3000, free_shipping_threshold = 50000");
	}

	private ResultActions save(String body) throws Exception {
		return mvc.perform(admin.apply(put("/api/admin/settings")).contentType(MediaType.APPLICATION_JSON).content(body));
	}

	@Test
	void 바꾼_배송비가_장바구니와_새_주문에_바로_반영된다() throws Exception {
		mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body("before", "{\"productId\":1,\"optionId\":11,\"quantity\":1}")))
				.andExpect(jsonPath("$.shippingFee").value(3000));

		save("{\"shippingFee\":2500,\"freeShippingThreshold\":30000}")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.shippingFee").value(2500))
				.andExpect(jsonPath("$.freeShippingThreshold").value(30000));

		mvc.perform(admin.apply(get("/api/admin/settings"))).andExpect(jsonPath("$.shippingFee").value(2500));
		mvc.perform(get("/api/settings/shipping")).andExpect(jsonPath("$.freeShippingThreshold").value(30000));
		mvc.perform(post("/api/cart/check").contentType(MediaType.APPLICATION_JSON)
				.content("{\"items\":[{\"productId\":1,\"optionId\":11,\"quantity\":1}]}"))
				.andExpect(jsonPath("$.shippingFee").value(2500));
		// 19,000 × 2 = 38,000 ≥ 30,000 → 무료
		mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
				.content(TestOrders.body("after", "{\"productId\":1,\"optionId\":11,\"quantity\":2}")))
				.andExpect(jsonPath("$.shippingFee").value(0));

		// 이미 들어온 주문의 배송비는 그대로입니다.
		org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject(
				"select shipping_fee from orders where idempotency_key = 'before'", Integer.class)).isEqualTo(3000);
	}

	@Test
	void 범위를_벗어나면_400이다() throws Exception {
		for (String body : new String[] { "{}", "{\"shippingFee\":-1,\"freeShippingThreshold\":0}",
				"{\"shippingFee\":100001,\"freeShippingThreshold\":0}",
				"{\"shippingFee\":0,\"freeShippingThreshold\":10000001}", "{\"shippingFee\":3000}" }) {
			save(body).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		}
	}

	@Test
	void 로그인하지_않으면_바꿀_수_없다() throws Exception {
		mvc.perform(get("/api/admin/settings")).andExpect(status().isUnauthorized());
	}
}
