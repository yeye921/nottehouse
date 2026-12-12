package team.delete.notteroom.category.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import team.delete.notteroom.support.TestProducts;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminCategoryApiTest {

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
		AdminSession.createAdmin(jdbc, encoder);
		admin = AdminSession.login(mvc);
	}

	private ResultActions create(String name) throws Exception {
		return mvc.perform(admin.apply(post("/api/admin/categories")).contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"%s\"}".formatted(name)));
	}

	private long createdId(String name) throws Exception {
		String body = create(name).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		return Long.parseLong(body.replaceAll(".*\"id\":(\\d+).*", "$1"));
	}

	@Test
	void 추가하면_맨_뒤에_붙고_이름의_앞뒤_공백은_지운다() throws Exception {
		createdId("클리커");
		create(" 무드등 ").andExpect(jsonPath("$.name").value("무드등")).andExpect(jsonPath("$.productCount").value(0));
		mvc.perform(admin.apply(get("/api/admin/categories")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.categories[0].name").value("클리커"))
				.andExpect(jsonPath("$.categories[1].name").value("무드등"));
	}

	@Test
	void 이름이_겹치거나_규칙에_맞지_않으면_400이다() throws Exception {
		long id = createdId("클리커");
		long other = createdId("무드등");
		create("클리커").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("같은 이름의 카테고리가 있습니다."));
		create(" ").andExpect(status().isBadRequest());
		create("가".repeat(21)).andExpect(status().isBadRequest());
		mvc.perform(admin.apply(put("/api/admin/categories/" + other)).contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"클리커\"}")).andExpect(status().isBadRequest());
		// 자기 이름 그대로 저장하는 것은 됩니다.
		mvc.perform(admin.apply(put("/api/admin/categories/" + id)).contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"클리커\"}")).andExpect(status().isOk());
	}

	@Test
	void 이름을_바꾸면_상품_수와_함께_돌려준다() throws Exception {
		long id = createdId("클리커");
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "HIDDEN", false, 1);
		TestProducts.product(jdbc, 2, "클리커 B", 19000, "ON_SALE", false, 2);
		TestProducts.addToCategory(jdbc, 1, id);
		TestProducts.addToCategory(jdbc, 2, id);
		jdbc.update("update product set deleted = true where id = 2");
		// 숨김 상품은 세고 삭제한 상품은 세지 않습니다.
		mvc.perform(admin.apply(put("/api/admin/categories/" + id)).contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"딸깍이\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("딸깍이"))
				.andExpect(jsonPath("$.productCount").value(1));
	}

	@Test
	void 순서를_바꾸려면_모든_카테고리를_빠짐없이_보내야_한다() throws Exception {
		long a = createdId("클리커");
		long b = createdId("키링");
		long c = createdId("무드등");
		mvc.perform(admin.apply(put("/api/admin/categories/order")).contentType(MediaType.APPLICATION_JSON)
				.content("{\"ids\":[%d,%d,%d]}".formatted(c, a, b)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.categories[0].name").value("무드등"))
				.andExpect(jsonPath("$.categories[2].name").value("키링"));
		mvc.perform(get("/api/categories")).andExpect(jsonPath("$.categories[0].id").value(c));

		mvc.perform(admin.apply(put("/api/admin/categories/order")).contentType(MediaType.APPLICATION_JSON)
				.content("{\"ids\":[%d,%d]}".formatted(a, b))).andExpect(status().isBadRequest());
		mvc.perform(admin.apply(put("/api/admin/categories/order")).contentType(MediaType.APPLICATION_JSON)
				.content("{\"ids\":[%d,%d,%d]}".formatted(a, a, b))).andExpect(status().isBadRequest());
	}

	@Test
	void 지우면_상품은_남고_카테고리에서만_빠진다() throws Exception {
		long id = createdId("클리커");
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", false, 1);
		TestProducts.addToCategory(jdbc, 1, id);
		mvc.perform(admin.apply(delete("/api/admin/categories/" + id))).andExpect(status().isNoContent());
		mvc.perform(get("/api/products"))
				.andExpect(jsonPath("$.products.length()").value(1))
				.andExpect(jsonPath("$.products[0].categoryIds.length()").value(0));
		assertThat(jdbc.queryForObject("select count(*) from product_category", Integer.class)).isZero();
	}

	@Test
	void 없는_카테고리는_404다() throws Exception {
		mvc.perform(admin.apply(delete("/api/admin/categories/999")))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("CATEGORY_NOT_FOUND"));
		mvc.perform(admin.apply(put("/api/admin/categories/999")).contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"클리커\"}")).andExpect(status().isNotFound());
	}

	@Test
	void 로그인하지_않으면_쓸_수_없다() throws Exception {
		mvc.perform(get("/api/admin/categories")).andExpect(status().is4xxClientError());
	}
}
