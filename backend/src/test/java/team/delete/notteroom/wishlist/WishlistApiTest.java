package team.delete.notteroom.wishlist;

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
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import team.delete.notteroom.support.TestProducts;

/** 찜하기 (M-14) */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WishlistApiTest {

	private static final String PASSWORD = "correct-horse-battery";

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@BeforeEach
	void setUp() {
		TestProducts.clear(jdbc);
		jdbc.update("delete from member");
		TestProducts.product(jdbc, 1, "클리커 A", 19000, "ON_SALE", true, 1);
		TestProducts.product(jdbc, 2, "클리커 B", 21000, "SOLD_OUT", true, 2);
		TestProducts.product(jdbc, 3, "숨긴 상품", 15000, "HIDDEN", false, 3);
		TestProducts.image(jdbc, 1, "/images/products/1/main-1.jpg", "MAIN", 1);
	}

	private MockHttpSession member(String loginId) throws Exception {
		return (MockHttpSession) mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"loginId":"%s","password":"%s","name":"김예원","phone":"01099990000","email":"%s@example.com",
						 "agreements":{"terms":true,"privacy":true,"age14":true}}
						""".formatted(loginId, PASSWORD, loginId)))
				.andExpect(status().isCreated()).andReturn().getRequest().getSession(false);
	}

	private ResultActions add(MockHttpSession session, long productId) throws Exception {
		var request = put("/api/wishlist/{id}", productId);
		return mvc.perform(session == null ? request : request.session(session));
	}

	private ResultActions list(MockHttpSession session) throws Exception {
		return mvc.perform(get("/api/wishlist").session(session));
	}

	private long memberId(String loginId) {
		return jdbc.queryForObject("select id from member where login_id = ?", Long.class, loginId);
	}

	@Test
	void 비회원은_찜할_수_없다() throws Exception {
		add(null, 1).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("LOGIN_REQUIRED"));
		mvc.perform(get("/api/wishlist")).andExpect(status().isUnauthorized());
		mvc.perform(delete("/api/wishlist/1")).andExpect(status().isUnauthorized());
	}

	@Test
	void 찜하면_최근_찜한_순으로_보이고_해제하면_빠진다() throws Exception {
		MockHttpSession session = member("yewon97");
		add(session, 1).andExpect(status().isNoContent());
		add(session, 2).andExpect(status().isNoContent());
		jdbc.update("update wishlist set created_at = now() - interval '1 hour' where product_id = 1");

		list(session).andExpect(status().isOk())
				.andExpect(jsonPath("$.products.length()").value(2))
				.andExpect(jsonPath("$.products[0].id").value(2))
				.andExpect(jsonPath("$.products[0].status").value("SOLD_OUT"))
				.andExpect(jsonPath("$.products[1].id").value(1))
				.andExpect(jsonPath("$.products[1].thumbnailUrl").value("/images/products/1/main-1.jpg"));

		mvc.perform(delete("/api/wishlist/2").session(session)).andExpect(status().isNoContent());
		list(session).andExpect(jsonPath("$.products.length()").value(1));
	}

	@Test
	void 같은_상품을_두_번_찜하거나_없는_찜을_해제해도_성공한다() throws Exception {
		MockHttpSession session = member("yewon97");
		add(session, 1).andExpect(status().isNoContent());
		add(session, 1).andExpect(status().isNoContent());
		mvc.perform(delete("/api/wishlist/2").session(session)).andExpect(status().isNoContent());
		assertThat(jdbc.queryForObject("select count(*) from wishlist", Integer.class)).isEqualTo(1);
	}

	@Test
	void 숨김_삭제_없는_상품은_찜할_수_없다() throws Exception {
		MockHttpSession session = member("yewon97");
		jdbc.update("update product set deleted = true where id = 2");
		add(session, 3).andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("PRODUCT_NOT_FOUND"));
		add(session, 2).andExpect(status().isNotFound());
		add(session, 999).andExpect(status().isNotFound());
	}

	@Test
	void 찜한_뒤_숨기거나_삭제한_상품은_목록에서_빠지고_해제는_된다() throws Exception {
		MockHttpSession session = member("yewon97");
		add(session, 1).andExpect(status().isNoContent());
		add(session, 2).andExpect(status().isNoContent());
		jdbc.update("update product set status = 'HIDDEN' where id = 1");
		jdbc.update("update product set deleted = true where id = 2");

		list(session).andExpect(jsonPath("$.products.length()").value(0));
		mvc.perform(delete("/api/wishlist/1").session(session)).andExpect(status().isNoContent());

		jdbc.update("update product set deleted = false where id = 2");
		list(session).andExpect(jsonPath("$.products.length()").value(1));
	}

	@Test
	void 백_개를_넘게_찜할_수_없다() throws Exception {
		MockHttpSession session = member("yewon97");
		long memberId = memberId("yewon97");
		for (int i = 0; i < WishlistService.MAX_ITEMS; i++) {
			long productId = 100 + i;
			TestProducts.product(jdbc, productId, "상품 " + i, 10000, "ON_SALE", false, 10 + i);
			jdbc.update("insert into wishlist (member_id, product_id) values (?, ?)", memberId, productId);
		}
		add(session, 1).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("WISHLIST_FULL"));
		// 이미 찜한 상품은 다시 눌러도 성공합니다.
		add(session, 100).andExpect(status().isNoContent());
	}

	@Test
	void 다른_회원의_찜은_보이지도_지워지지도_않는다() throws Exception {
		MockHttpSession first = member("yewon97");
		MockHttpSession second = member("other97");
		add(first, 1).andExpect(status().isNoContent());

		list(second).andExpect(jsonPath("$.products.length()").value(0));
		mvc.perform(delete("/api/wishlist/1").session(second)).andExpect(status().isNoContent());
		list(first).andExpect(jsonPath("$.products.length()").value(1));
	}

	@Test
	void 탈퇴하면_찜_목록도_지운다() throws Exception {
		MockHttpSession session = member("yewon97");
		long memberId = memberId("yewon97");
		add(session, 1).andExpect(status().isNoContent());

		mvc.perform(delete("/api/members/me").session(session).contentType(MediaType.APPLICATION_JSON)
				.content("{\"password\":\"%s\"}".formatted(PASSWORD))).andExpect(status().isNoContent());

		assertThat(jdbc.queryForObject("select count(*) from wishlist where member_id = ?", Integer.class,
				memberId)).isZero();
	}
}
