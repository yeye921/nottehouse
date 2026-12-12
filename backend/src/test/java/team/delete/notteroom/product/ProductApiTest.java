package team.delete.notteroom.product;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import team.delete.notteroom.support.TestProducts;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ProductApiTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@BeforeEach
	void setUp() {
		TestProducts.clear(jdbc);
		// 노출 순서는 2번 → 1번. 3번은 숨김
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", true, 2);
		TestProducts.product(jdbc, 2, "클리커 B", 21000, "SOLD_OUT", false, 1);
		TestProducts.product(jdbc, 3, "숨긴 상품", 5000, "HIDDEN", false, 0);
		TestProducts.option(jdbc, 12, 1, "하이무 미드나잇", 0, false, 2);
		TestProducts.option(jdbc, 11, 1, "HMX V0-T", 0, false, 1);
		TestProducts.option(jdbc, 13, 1, "카일 박스 백축", 1000, true, 3);
		TestProducts.image(jdbc, 1, "/images/products/1/main-2.jpg", "MAIN", 2);
		TestProducts.image(jdbc, 1, "/images/products/1/main-1.jpg", "MAIN", 1);
		TestProducts.image(jdbc, 1, "/images/products/1/detail-1.jpg", "DETAIL", 1);
	}

	@Test
	void 목록은_숨김을_빼고_노출_순서대로_준다() throws Exception {
		mvc.perform(get("/api/products"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.products.length()").value(2))
				.andExpect(jsonPath("$.products[0].id").value(2))
				.andExpect(jsonPath("$.products[0].status").value("SOLD_OUT"))
				.andExpect(jsonPath("$.products[0].thumbnailUrl").value(""))
				.andExpect(jsonPath("$.products[1].id").value(1))
				.andExpect(jsonPath("$.products[1].name").value("클리커 A"))
				.andExpect(jsonPath("$.products[1].price").value(19000))
				.andExpect(jsonPath("$.products[1].status").value("ON_SALE"))
				.andExpect(jsonPath("$.products[1].madeToOrder").value(true))
				.andExpect(jsonPath("$.products[1].thumbnailUrl").value("/images/products/1/main-1.jpg"));
	}

	@Test
	void 상세는_사진과_옵션을_순서대로_준다() throws Exception {
		mvc.perform(get("/api/products/1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(1))
				.andExpect(jsonPath("$.description").value("클리커 A 설명"))
				.andExpect(jsonPath("$.mainImages[0]").value("/images/products/1/main-1.jpg"))
				.andExpect(jsonPath("$.mainImages[1]").value("/images/products/1/main-2.jpg"))
				.andExpect(jsonPath("$.detailImages.length()").value(1))
				.andExpect(jsonPath("$.options.length()").value(3))
				.andExpect(jsonPath("$.options[0].id").value(11))
				.andExpect(jsonPath("$.options[2].name").value("카일 박스 백축"))
				.andExpect(jsonPath("$.options[2].extraPrice").value(1000))
				.andExpect(jsonPath("$.options[2].soldOut").value(true));
	}

	@Test
	void 정가가_있으면_할인율을_소수점을_버려_함께_준다() throws Exception {
		// 19,000 / 23,900 → 20.5% → 20
		TestProducts.listPrice(jdbc, 1, 23900);
		mvc.perform(get("/api/products"))
				.andExpect(jsonPath("$.products[0].listPrice").value((Object) null))
				.andExpect(jsonPath("$.products[0].discountRate").value((Object) null))
				.andExpect(jsonPath("$.products[1].price").value(19000))
				.andExpect(jsonPath("$.products[1].listPrice").value(23900))
				.andExpect(jsonPath("$.products[1].discountRate").value(20));
		mvc.perform(get("/api/products/1"))
				.andExpect(jsonPath("$.listPrice").value(23900))
				.andExpect(jsonPath("$.discountRate").value(20));
	}

	@Test
	void 숨김_상품의_상세는_404다() throws Exception {
		mvc.perform(get("/api/products/3"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("PRODUCT_NOT_FOUND"));
	}

	@Test
	void 없는_상품의_상세는_404다() throws Exception {
		mvc.perform(get("/api/products/999"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("PRODUCT_NOT_FOUND"));
	}

	@Test
	void 숫자가_아닌_상품_번호는_400이다() throws Exception {
		mvc.perform(get("/api/products/abc"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
	}

	@Test
	void 카테고리를_주면_그_카테고리_상품만_주고_상품마다_카테고리를_순서대로_준다() throws Exception {
		TestProducts.category(jdbc, 1, "키링", 2);
		TestProducts.category(jdbc, 2, "클리커", 1);
		TestProducts.addToCategory(jdbc, 1, 1);
		TestProducts.addToCategory(jdbc, 1, 2);
		TestProducts.addToCategory(jdbc, 3, 2);

		// 숨김 상품(3번)은 카테고리에 들어 있어도 빠집니다.
		mvc.perform(get("/api/products").param("category", "2"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.products.length()").value(1))
				.andExpect(jsonPath("$.products[0].id").value(1))
				.andExpect(jsonPath("$.products[0].categoryIds[0]").value(2))
				.andExpect(jsonPath("$.products[0].categoryIds[1]").value(1));
		mvc.perform(get("/api/products"))
				.andExpect(jsonPath("$.products[0].categoryIds.length()").value(0));
		mvc.perform(get("/api/products").param("category", "999"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.products.length()").value(0));
		mvc.perform(get("/api/categories"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.categories.length()").value(2))
				.andExpect(jsonPath("$.categories[0].name").value("클리커"))
				.andExpect(jsonPath("$.categories[1].id").value(1));
	}

	@Test
	void 검색어는_상품명에서_대소문자와_앞뒤_공백을_가리지_않고_찾는다() throws Exception {
		TestProducts.product(jdbc, 4, "Mini Lamp", 30000, "ON_SALE", false, 3);
		mvc.perform(get("/api/products").param("q", "  mini "))
				.andExpect(jsonPath("$.products.length()").value(1))
				.andExpect(jsonPath("$.products[0].id").value(4));
		mvc.perform(get("/api/products").param("q", "클리커"))
				.andExpect(jsonPath("$.products.length()").value(2));
		// 설명 글과 숨김 상품은 찾지 않습니다.
		mvc.perform(get("/api/products").param("q", "설명"))
				.andExpect(jsonPath("$.products.length()").value(0));
		mvc.perform(get("/api/products").param("q", "숨긴"))
				.andExpect(jsonPath("$.products.length()").value(0));
		mvc.perform(get("/api/products").param("q", "   "))
				.andExpect(jsonPath("$.products.length()").value(3));
		mvc.perform(get("/api/products").param("q", "가".repeat(51)))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
	}

	@Test
	void 카테고리와_검색어를_함께_주면_둘_다_맞는_상품만_준다() throws Exception {
		TestProducts.category(jdbc, 1, "클리커", 1);
		TestProducts.addToCategory(jdbc, 1, 1);
		mvc.perform(get("/api/products").param("category", "1").param("q", "클리커 B"))
				.andExpect(jsonPath("$.products.length()").value(0));
		mvc.perform(get("/api/products").param("category", "1").param("q", "a"))
				.andExpect(jsonPath("$.products.length()").value(1))
				.andExpect(jsonPath("$.products[0].id").value(1));
	}
}
