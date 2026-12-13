package team.delete.notteroom.popup;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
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

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PopupApiTest {

	private static final String IMAGE = "/images/uploads/2026/12/3f1c9a2e.jpg";

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	PasswordEncoder encoder;

	AdminSession admin;

	@BeforeEach
	void setUp() throws Exception {
		AdminSession.createAdmin(jdbc, encoder);
		admin = AdminSession.login(mvc);
	}

	@AfterEach
	void restore() {
		jdbc.update("update popup set enabled = false, image_path = null, link_url = null");
	}

	private ResultActions save(String body) throws Exception {
		return mvc.perform(admin.apply(put("/api/admin/popup")).contentType(MediaType.APPLICATION_JSON).content(body));
	}

	@Test
	void 처음에는_꺼져_있어_204다() throws Exception {
		mvc.perform(get("/api/popup")).andExpect(status().isNoContent()).andExpect(content().string(""));
		mvc.perform(admin.apply(get("/api/admin/popup")))
				.andExpect(jsonPath("$.enabled").value(false))
				.andExpect(jsonPath("$.imageUrl").doesNotExist())
				.andExpect(jsonPath("$.linkUrl").doesNotExist());
	}

	@Test
	void 켜면_손님에게_그림과_주소를_준다() throws Exception {
		save("{\"enabled\":true,\"imageUrl\":\"" + IMAGE + "\",\"linkUrl\":\" /products/9001 \"}")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.enabled").value(true))
				.andExpect(jsonPath("$.linkUrl").value("/products/9001"));

		mvc.perform(get("/api/popup"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.imageUrl").value(IMAGE))
				.andExpect(jsonPath("$.linkUrl").value("/products/9001"));
	}

	@Test
	void 주소가_없으면_null로_주고_끄면_다시_204다() throws Exception {
		save("{\"enabled\":true,\"imageUrl\":\"" + IMAGE + "\",\"linkUrl\":\"\"}").andExpect(status().isOk());
		mvc.perform(get("/api/popup")).andExpect(jsonPath("$.linkUrl").doesNotExist());

		// 끄더라도 그림과 주소는 남겨 두어 다시 켤 때 쓸 수 있습니다.
		save("{\"enabled\":false,\"imageUrl\":\"" + IMAGE + "\",\"linkUrl\":\"https://instagram.com/notteroom\"}")
				.andExpect(jsonPath("$.imageUrl").value(IMAGE));
		mvc.perform(get("/api/popup")).andExpect(status().isNoContent());
	}

	@Test
	void 규칙에_맞지_않으면_400이다() throws Exception {
		String longLink = "/" + "a".repeat(500);
		for (String body : new String[] { "{}", "{\"enabled\":true,\"imageUrl\":null,\"linkUrl\":null}",
				"{\"enabled\":false,\"imageUrl\":\"https://other.site/a.jpg\",\"linkUrl\":null}",
				"{\"enabled\":false,\"imageUrl\":\"/images/uploads/../../etc/passwd\",\"linkUrl\":null}",
				"{\"enabled\":false,\"imageUrl\":null,\"linkUrl\":\"//evil.example\"}",
				"{\"enabled\":false,\"imageUrl\":null,\"linkUrl\":\"javascript:alert(1)\"}",
				"{\"enabled\":false,\"imageUrl\":null,\"linkUrl\":\"http://insecure.example\"}",
				"{\"enabled\":false,\"imageUrl\":null,\"linkUrl\":\"/a b\"}",
				"{\"enabled\":false,\"imageUrl\":null,\"linkUrl\":\"" + longLink + "\"}" }) {
			save(body).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
		}
	}

	@Test
	void 이미_저장된_그림은_업로드_주소가_아니어도_그대로_둘_수_있다() throws Exception {
		jdbc.update("update popup set enabled = true, image_path = '/curation/a.jpg' where id = 1");
		save("{\"enabled\":false,\"imageUrl\":\"/curation/a.jpg\",\"linkUrl\":null}").andExpect(status().isOk());
		save("{\"enabled\":false,\"imageUrl\":\"/curation/b.jpg\",\"linkUrl\":null}")
				.andExpect(status().isBadRequest());
	}

	@Test
	void 관리자가_아니면_보거나_바꿀_수_없다() throws Exception {
		mvc.perform(get("/api/admin/popup")).andExpect(status().isUnauthorized());
		mvc.perform(put("/api/admin/popup").contentType(MediaType.APPLICATION_JSON)
				.content("{\"enabled\":true,\"imageUrl\":\"" + IMAGE + "\",\"linkUrl\":null}"))
				.andExpect(status().isForbidden());
		mvc.perform(get("/api/popup")).andExpect(status().isNoContent());
	}
}
