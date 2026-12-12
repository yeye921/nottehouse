package team.delete.notteroom.cart;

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

import team.delete.notteroom.support.TestProducts;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CartCheckApiTest {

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
		TestProducts.option(jdbc, 11, 1, "HMX V0-T", 0, false, 1);
		TestProducts.option(jdbc, 12, 1, "카일 박스 백축", 1000, false, 2);
		TestProducts.option(jdbc, 13, 1, "품절 옵션", 0, true, 3);
		TestProducts.option(jdbc, 21, 2, "HMX V0-T", 0, false, 1);
		TestProducts.option(jdbc, 31, 3, "HMX V0-T", 0, false, 1);
		TestProducts.image(jdbc, 1, "/images/products/1/main-1.jpg", "MAIN", 1);
	}

	private ResultActions check(String body) throws Exception {
		return mvc.perform(post("/api/cart/check").contentType(MediaType.APPLICATION_JSON).content(body));
	}

	@Test
	void DB_가격과_옵션_추가금으로_금액을_계산한다() throws Exception {
		check("""
				{"items":[{"productId":1,"optionId":11,"quantity":1},{"productId":1,"optionId":12,"quantity":1}]}
				""")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.items[0].productName").value("클리커 A"))
				.andExpect(jsonPath("$.items[0].optionName").value("HMX V0-T"))
				.andExpect(jsonPath("$.items[0].thumbnailUrl").value("/images/products/1/main-1.jpg"))
				.andExpect(jsonPath("$.items[0].unitPrice").value(19000))
				.andExpect(jsonPath("$.items[0].madeToOrder").value(true))
				.andExpect(jsonPath("$.items[0].available").value(true))
				.andExpect(jsonPath("$.items[0].unavailableReason").value((Object) null))
				.andExpect(jsonPath("$.items[1].unitPrice").value(20000))
				.andExpect(jsonPath("$.items[1].lineAmount").value(20000))
				.andExpect(jsonPath("$.itemsAmount").value(39000))
				.andExpect(jsonPath("$.shippingFee").value(3000))
				.andExpect(jsonPath("$.totalAmount").value(42000));
	}

	@Test
	void 할인_상품은_판매가로_계산하고_정가에도_옵션_추가금을_더해_보여준다() throws Exception {
		TestProducts.listPrice(jdbc, 1, 24000);
		check("""
				{"items":[{"productId":1,"optionId":11,"quantity":2},{"productId":1,"optionId":12,"quantity":1}]}
				""")
				.andExpect(jsonPath("$.items[0].unitPrice").value(19000))
				.andExpect(jsonPath("$.items[0].listUnitPrice").value(24000))
				.andExpect(jsonPath("$.items[0].lineAmount").value(38000))
				.andExpect(jsonPath("$.items[1].unitPrice").value(20000))
				.andExpect(jsonPath("$.items[1].listUnitPrice").value(25000))
				.andExpect(jsonPath("$.itemsAmount").value(58000));
		check("""
				{"items":[{"productId":2,"optionId":21,"quantity":1}]}
				""").andExpect(jsonPath("$.items[0].listUnitPrice").value((Object) null));
	}

	@Test
	void 상품_금액이_5만원_이상이면_배송비가_없다() throws Exception {
		// 20,000 × 2 + 19,000 = 59,000
		check("""
				{"items":[{"productId":1,"optionId":12,"quantity":2},{"productId":1,"optionId":11,"quantity":1}]}
				""")
				.andExpect(jsonPath("$.itemsAmount").value(59000))
				.andExpect(jsonPath("$.shippingFee").value(0))
				.andExpect(jsonPath("$.totalAmount").value(59000));
	}

	@Test
	void 품절_항목은_사유를_알리고_합계에서_뺀다() throws Exception {
		check("""
				{"items":[
				  {"productId":2,"optionId":21,"quantity":1},
				  {"productId":1,"optionId":13,"quantity":3},
				  {"productId":1,"optionId":11,"quantity":2}
				]}
				""")
				.andExpect(status().isOk())
				// 상품 전체 품절
				.andExpect(jsonPath("$.items[0].available").value(false))
				.andExpect(jsonPath("$.items[0].unavailableReason").value("SOLD_OUT"))
				.andExpect(jsonPath("$.items[0].productName").value("클리커 B"))
				// 옵션 품절
				.andExpect(jsonPath("$.items[1].available").value(false))
				.andExpect(jsonPath("$.items[1].unavailableReason").value("SOLD_OUT"))
				.andExpect(jsonPath("$.items[2].available").value(true))
				.andExpect(jsonPath("$.itemsAmount").value(38000))
				.andExpect(jsonPath("$.totalAmount").value(41000));
	}

	@Test
	void 없거나_숨긴_항목은_NOT_FOUND로_요청_순서대로_돌려준다() throws Exception {
		check("""
				{"items":[
				  {"productId":3,"optionId":31,"quantity":1},
				  {"productId":999,"optionId":11,"quantity":1},
				  {"productId":1,"optionId":21,"quantity":1},
				  {"productId":1,"optionId":11,"quantity":1}
				]}
				""")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.items.length()").value(4))
				// 숨김 상품
				.andExpect(jsonPath("$.items[0].productId").value(3))
				.andExpect(jsonPath("$.items[0].unavailableReason").value("NOT_FOUND"))
				.andExpect(jsonPath("$.items[0].productName").value(""))
				.andExpect(jsonPath("$.items[0].unitPrice").value(0))
				// 없는 상품
				.andExpect(jsonPath("$.items[1].unavailableReason").value("NOT_FOUND"))
				// 다른 상품의 옵션
				.andExpect(jsonPath("$.items[2].unavailableReason").value("NOT_FOUND"))
				.andExpect(jsonPath("$.items[3].available").value(true))
				.andExpect(jsonPath("$.itemsAmount").value(19000));
	}

	@Test
	void 수량이_1에서_10을_벗어나면_400이다() throws Exception {
		check("""
				{"items":[{"productId":1,"optionId":11,"quantity":0}]}
				""").andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_QUANTITY"));
		check("""
				{"items":[{"productId":1,"optionId":11,"quantity":11}]}
				""").andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_QUANTITY"));
	}

	@Test
	void 값이_빠졌거나_형태가_틀리면_400이다() throws Exception {
		check("""
				{"items":[{"productId":1,"quantity":1}]}
				""").andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		check("{}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		check("not json").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
	}
}
