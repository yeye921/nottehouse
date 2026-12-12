package team.delete.notteroom.product.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminProductApiTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	PasswordEncoder encoder;

	@Autowired
	ObjectMapper json;

	AdminSession admin;

	@BeforeEach
	void setUp() throws Exception {
		TestProducts.clear(jdbc);
		AdminSession.createAdmin(jdbc, encoder);
		admin = AdminSession.login(mvc);
	}

	private static String body(String status, String options) {
		return """
				{"name":"클리커 E","price":20000,"description":"새 클리커","status":"%s","madeToOrder":true,
				 "displayOrder":3,"mainImages":["/images/uploads/2026/12/a.jpg","/images/uploads/2026/12/b.png"],
				 "detailImages":["/images/uploads/2026/12/c.webp"],"options":[%s]}
				""".formatted(status, options);
	}

	private static final String TWO_OPTIONS = """
			{"id":null,"name":"HMX V0-T","extraPrice":0,"soldOut":false},
			{"id":null,"name":"카일 박스 백축","extraPrice":1000,"soldOut":true}
			""";

	private ResultActions create(String body) throws Exception {
		return mvc.perform(admin.apply(post("/api/admin/products")).contentType(MediaType.APPLICATION_JSON).content(body));
	}

	private ResultActions update(long id, String body) throws Exception {
		return mvc.perform(admin.apply(put("/api/admin/products/" + id)).contentType(MediaType.APPLICATION_JSON)
				.content(body));
	}

	private JsonNode created(String body) throws Exception {
		return json.readTree(create(body).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
	}

	@Test
	void 상품을_등록하면_고객_화면에도_같은_순서로_나온다() throws Exception {
		JsonNode product = created(body("ON_SALE", TWO_OPTIONS));
		long id = product.path("id").asLong();

		assertThat(product.path("name").asString()).isEqualTo("클리커 E");
		assertThat(product.path("status").asString()).isEqualTo("ON_SALE");
		assertThat(product.path("options").size()).isEqualTo(2);
		assertThat(product.path("options").get(1).path("soldOut").asBoolean()).isTrue();

		mvc.perform(get("/api/products/" + id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.price").value(20000))
				.andExpect(jsonPath("$.mainImages[0]").value("/images/uploads/2026/12/a.jpg"))
				.andExpect(jsonPath("$.mainImages[1]").value("/images/uploads/2026/12/b.png"))
				.andExpect(jsonPath("$.detailImages[0]").value("/images/uploads/2026/12/c.webp"))
				.andExpect(jsonPath("$.options[0].name").value("HMX V0-T"))
				.andExpect(jsonPath("$.options[1].extraPrice").value(1000));
	}

	@Test
	void 상품_정보_고시를_순서대로_저장하고_수정하면_통째로_바꾼다() throws Exception {
		String notice = """
				,"infoNotice":[{"label":" 품명 및 모델명 ","value":" 클리커 E "},{"label":"재질","value":"PLA"}]}
				""";
		JsonNode product = created(body("ON_SALE", TWO_OPTIONS).strip().replaceFirst("}$", notice));
		long id = product.path("id").asLong();
		assertThat(product.path("infoNotice").size()).isEqualTo(2);

		// 앞뒤 공백은 지우고 순서대로 돌려줍니다.
		mvc.perform(get("/api/products/" + id))
				.andExpect(jsonPath("$.infoNotice.length()").value(2))
				.andExpect(jsonPath("$.infoNotice[0].label").value("품명 및 모델명"))
				.andExpect(jsonPath("$.infoNotice[0].value").value("클리커 E"))
				.andExpect(jsonPath("$.infoNotice[1].label").value("재질"));

		update(id, body("ON_SALE", TWO_OPTIONS).strip()
				.replaceFirst("}$", ",\"infoNotice\":[{\"label\":\"제조국\",\"value\":\"대한민국\"}]}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.infoNotice.length()").value(1))
				.andExpect(jsonPath("$.infoNotice[0].label").value("제조국"));
		assertThat(jdbc.queryForObject("select count(*) from product_info_notice where product_id = ?",
				Integer.class, id)).isEqualTo(1);

		// 빠뜨리면 빈 목록이 되고, 고객 화면에도 빈 배열로 나옵니다.
		update(id, body("ON_SALE", TWO_OPTIONS)).andExpect(jsonPath("$.infoNotice.length()").value(0));
		mvc.perform(get("/api/products/" + id)).andExpect(jsonPath("$.infoNotice.length()").value(0));
	}

	@Test
	void 정가를_넣으면_할인_상품이_되고_지우면_할인이_끝난다() throws Exception {
		String discounted = body("ON_SALE", TWO_OPTIONS).replace("\"price\":20000", "\"price\":20000,\"listPrice\":25000");
		JsonNode product = created(discounted);
		long id = product.path("id").asLong();
		assertThat(product.path("listPrice").asInt()).isEqualTo(25000);

		mvc.perform(get("/api/products/" + id)).andExpect(jsonPath("$.discountRate").value(20));
		mvc.perform(admin.apply(get("/api/admin/products"))).andExpect(jsonPath("$.products[0].listPrice").value(25000));

		update(id, body("ON_SALE", TWO_OPTIONS)).andExpect(status().isOk())
				.andExpect(jsonPath("$.listPrice").value((Object) null));
		mvc.perform(get("/api/products/" + id))
				.andExpect(jsonPath("$.listPrice").value((Object) null))
				.andExpect(jsonPath("$.discountRate").value((Object) null));
	}

	@Test
	void 관리자_목록에는_숨김_상품도_나온다() throws Exception {
		created(body("HIDDEN", TWO_OPTIONS).replace("\"displayOrder\":3", "\"displayOrder\":1"));
		created(body("ON_SALE", TWO_OPTIONS).replace("클리커 E", "클리커 F"));

		mvc.perform(admin.apply(get("/api/admin/products")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.products.length()").value(2))
				.andExpect(jsonPath("$.products[0].status").value("HIDDEN"))
				.andExpect(jsonPath("$.products[0].thumbnailUrl").value("/images/uploads/2026/12/a.jpg"))
				.andExpect(jsonPath("$.products[0].optionCount").value(2))
				.andExpect(jsonPath("$.products[1].name").value("클리커 F"));

		mvc.perform(get("/api/products")).andExpect(jsonPath("$.products.length()").value(1));
	}

	@Test
	void 수정하면_사진_순서와_옵션을_요청대로_바꾼다() throws Exception {
		JsonNode product = created(body("ON_SALE", TWO_OPTIONS));
		long id = product.path("id").asLong();
		long first = product.path("options").get(0).path("id").asLong();

		update(id, """
				{"name":"클리커 E2","price":21000,"description":"","status":"SOLD_OUT","madeToOrder":false,"displayOrder":5,
				 "mainImages":["/images/uploads/2026/12/b.png"],"detailImages":[],
				 "options":[{"id":null,"name":"새 스위치","extraPrice":500,"soldOut":false},
				            {"id":%d,"name":"HMX V0-T 개선","extraPrice":0,"soldOut":true}]}
				""".formatted(first))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("클리커 E2"))
				.andExpect(jsonPath("$.status").value("SOLD_OUT"))
				.andExpect(jsonPath("$.madeToOrder").value(false))
				.andExpect(jsonPath("$.mainImages.length()").value(1))
				.andExpect(jsonPath("$.detailImages.length()").value(0))
				.andExpect(jsonPath("$.options.length()").value(2))
				.andExpect(jsonPath("$.options[0].name").value("새 스위치"))
				.andExpect(jsonPath("$.options[1].id").value(first))
				.andExpect(jsonPath("$.options[1].name").value("HMX V0-T 개선"));

		// 주문된 적 없는 옵션(두 번째)은 실제로 지웁니다.
		assertThat(jdbc.queryForObject("select count(*) from product_option where product_id = ?", Integer.class, id))
				.isEqualTo(2);
	}

	@Test
	void 주문된_옵션을_지우면_감추고_고객은_더_살_수_없다() throws Exception {
		JsonNode product = created(body("ON_SALE", TWO_OPTIONS.replace("\"soldOut\":true", "\"soldOut\":false")));
		long id = product.path("id").asLong();
		long ordered = product.path("options").get(0).path("id").asLong();
		long other = product.path("options").get(1).path("id").asLong();
		String item = "{\"productId\":%d,\"optionId\":%d,\"quantity\":1}".formatted(id, ordered);
		mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(TestOrders.body("k1", item)))
				.andExpect(status().isCreated());

		update(id, body("ON_SALE", "{\"id\":%d,\"name\":\"카일 박스 백축\",\"extraPrice\":1000,\"soldOut\":false}"
				.formatted(other))).andExpect(status().isOk()).andExpect(jsonPath("$.options.length()").value(1));

		// 주문 기록이 가리키므로 남아 있고, 감춘 표시만 됩니다.
		assertThat(jdbc.queryForObject("select deleted from product_option where id = ?", Boolean.class, ordered))
				.isTrue();
		mvc.perform(get("/api/products/" + id)).andExpect(jsonPath("$.options.length()").value(1));
		mvc.perform(post("/api/cart/check").contentType(MediaType.APPLICATION_JSON)
				.content("{\"items\":[" + item + "]}"))
				.andExpect(jsonPath("$.items[0].unavailableReason").value("NOT_FOUND"));
		mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(TestOrders.body("k2", item)))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("ITEM_UNAVAILABLE"));

		// 감춘 옵션 번호로는 다시 수정할 수 없습니다.
		update(id, body("ON_SALE", "{\"id\":%d,\"name\":\"되살리기\",\"extraPrice\":0,\"soldOut\":false}"
				.formatted(ordered))).andExpect(status().isBadRequest());
	}

	@Test
	void 다른_상품의_옵션_번호는_받지_않는다() throws Exception {
		long a = created(body("ON_SALE", TWO_OPTIONS)).path("id").asLong();
		long otherOption = created(body("ON_SALE", TWO_OPTIONS).replace("클리커 E", "클리커 F")).path("options").get(0)
				.path("id").asLong();

		update(a, body("ON_SALE", "{\"id\":%d,\"name\":\"훔친 옵션\",\"extraPrice\":0,\"soldOut\":false}"
				.formatted(otherOption)))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
	}

	@Test
	void 규칙에_맞지_않으면_400이다() throws Exception {
		String valid = body("ON_SALE", TWO_OPTIONS);
		for (String broken : List.of(
				valid.replace("\"클리커 E\"", "\" \""),
				valid.replace("\"price\":20000", "\"price\":-1"),
				valid.replace("\"price\":20000", "\"price\":10000001"),
				// 정가가 판매가보다 작거나 같고, 할인율이 1% 미만이거나, 너무 큼
				valid.replace("\"price\":20000", "\"price\":20000,\"listPrice\":20000"),
				valid.replace("\"price\":20000", "\"price\":20000,\"listPrice\":19000"),
				valid.replace("\"price\":20000", "\"price\":20000,\"listPrice\":20100"),
				valid.replace("\"price\":20000", "\"price\":20000,\"listPrice\":10000001"),
				valid.replace("\"status\":\"ON_SALE\"", "\"status\":\"DELETED\""),
				valid.replace("\"displayOrder\":3", "\"displayOrder\":10000"),
				body("ON_SALE", ""),
				body("ON_SALE", TWO_OPTIONS.replace("카일 박스 백축", "HMX V0-T")),
				body("ON_SALE", TWO_OPTIONS.replace("\"extraPrice\":1000", "\"extraPrice\":-500")),
				valid.replace("/images/uploads/2026/12/a.jpg", "https://evil.example/x.jpg"),
				valid.replace("/images/uploads/2026/12/a.jpg", "/images/../secret"),
				valid.strip().replaceFirst("}$", ",\"infoNotice\":[{\"label\":\" \",\"value\":\"PLA\"}]}"),
				valid.strip().replaceFirst("}$", ",\"infoNotice\":[{\"label\":\"재질\",\"value\":\"\"}]}"),
				valid.strip().replaceFirst("}$", ",\"infoNotice\":[{\"label\":\"재질\",\"value\":\"" + "가".repeat(501) + "\"}]}"),
				valid.strip().replaceFirst("}$", ",\"infoNotice\":[" + String.join(",",
						java.util.Collections.nCopies(31, "{\"label\":\"재질\",\"value\":\"PLA\"}")) + "]}"),
				// 숨김이 아닌데 대표 사진이 없음
				valid.replace("\"/images/uploads/2026/12/a.jpg\",\"/images/uploads/2026/12/b.png\"", ""))) {
			create(broken).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		}
		assertThat(jdbc.queryForObject("select count(*) from product", Integer.class)).isZero();

		// 숨김 상품은 사진 없이 저장할 수 있습니다.
		create(body("HIDDEN", TWO_OPTIONS).replace("\"/images/uploads/2026/12/a.jpg\",\"/images/uploads/2026/12/b.png\"", ""))
				.andExpect(status().isCreated());
	}

	@Test
	void 상품을_삭제하면_어디에도_나오지_않고_주문_기록은_남는다() throws Exception {
		JsonNode product = created(body("ON_SALE", TWO_OPTIONS.replace("\"soldOut\":true", "\"soldOut\":false")));
		long id = product.path("id").asLong();
		long option = product.path("options").get(0).path("id").asLong();
		long kept = created(body("ON_SALE", TWO_OPTIONS).replace("클리커 E", "클리커 F")).path("id").asLong();
		String item = "{\"productId\":%d,\"optionId\":%d,\"quantity\":1}".formatted(id, option);
		mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(TestOrders.body("d1", item)))
				.andExpect(status().isCreated());

		mvc.perform(admin.apply(delete("/api/admin/products/" + id))).andExpect(status().isNoContent());

		// 주문이 가리키므로 행은 남고 삭제 표시만 됩니다.
		assertThat(jdbc.queryForObject("select deleted from product where id = ?", Boolean.class, id)).isTrue();
		assertThat(jdbc.queryForObject("select count(*) from order_item where product_id = ?", Integer.class, id))
				.isEqualTo(1);

		mvc.perform(admin.apply(get("/api/admin/products")))
				.andExpect(jsonPath("$.products.length()").value(1))
				.andExpect(jsonPath("$.products[0].id").value(kept));
		mvc.perform(admin.apply(get("/api/admin/products/" + id))).andExpect(status().isNotFound());
		mvc.perform(get("/api/products")).andExpect(jsonPath("$.products.length()").value(1));
		mvc.perform(get("/api/products/" + id)).andExpect(status().isNotFound());
		mvc.perform(post("/api/cart/check").contentType(MediaType.APPLICATION_JSON)
				.content("{\"items\":[" + item + "]}"))
				.andExpect(jsonPath("$.items[0].unavailableReason").value("NOT_FOUND"));
		mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(TestOrders.body("d2", item)))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("ITEM_UNAVAILABLE"));

		// 지운 상품은 다시 지우거나 고칠 수 없습니다.
		mvc.perform(admin.apply(delete("/api/admin/products/" + id)))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("PRODUCT_NOT_FOUND"));
		update(id, body("ON_SALE", TWO_OPTIONS)).andExpect(status().isNotFound());
	}

	@Test
	void 로그인하지_않으면_삭제할_수_없다() throws Exception {
		long id = created(body("ON_SALE", TWO_OPTIONS)).path("id").asLong();

		mvc.perform(delete("/api/admin/products/" + id)).andExpect(status().is4xxClientError());

		assertThat(jdbc.queryForObject("select deleted from product where id = ?", Boolean.class, id)).isFalse();
	}

	@Test
	void 없는_상품은_404다() throws Exception {
		update(999999, body("ON_SALE", TWO_OPTIONS)).andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("PRODUCT_NOT_FOUND"));
		mvc.perform(admin.apply(get("/api/admin/products/999999"))).andExpect(status().isNotFound());
		mvc.perform(admin.apply(delete("/api/admin/products/999999"))).andExpect(status().isNotFound());
	}

	@Test
	void 카테고리를_여러_개_저장하고_수정하면_통째로_바꾼다() throws Exception {
		TestProducts.category(jdbc, 1, "클리커", 1);
		TestProducts.category(jdbc, 2, "키링", 2);
		JsonNode product = created(body("ON_SALE", TWO_OPTIONS).strip().replaceFirst("}$", ",\"categoryIds\":[2,1]}"));
		long id = product.path("id").asLong();
		// 카테고리 순서대로 돌려줍니다.
		assertThat(product.path("categoryIds").get(0).asLong()).isEqualTo(1);
		assertThat(product.path("categoryIds").get(1).asLong()).isEqualTo(2);
		mvc.perform(admin.apply(get("/api/admin/products"))).andExpect(jsonPath("$.products[0].categoryIds.length()").value(2));

		update(id, body("ON_SALE", TWO_OPTIONS).strip().replaceFirst("}$", ",\"categoryIds\":[2]}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.categoryIds.length()").value(1))
				.andExpect(jsonPath("$.categoryIds[0]").value(2));

		// 빠뜨리면 빈 목록이 됩니다.
		update(id, body("ON_SALE", TWO_OPTIONS)).andExpect(jsonPath("$.categoryIds.length()").value(0));
	}

	@Test
	void 없는_카테고리나_겹친_카테고리는_400이다() throws Exception {
		TestProducts.category(jdbc, 1, "클리커", 1);
		create(body("ON_SALE", TWO_OPTIONS).strip().replaceFirst("}$", ",\"categoryIds\":[999]}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		create(body("ON_SALE", TWO_OPTIONS).strip().replaceFirst("}$", ",\"categoryIds\":[1,1]}"))
				.andExpect(status().isBadRequest());
		assertThat(jdbc.queryForObject("select count(*) from product", Integer.class)).isZero();
	}
}
