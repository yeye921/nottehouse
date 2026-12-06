package team.delete.notteroom.upload;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import team.delete.notteroom.support.AdminSession;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ImageUploadApiTest {

	private static final byte[] PNG = { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 0, 0, 0, 13 };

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
		AdminSession.createAdmin(jdbc, encoder);
		admin = AdminSession.login(mvc);
	}

	private ResultActions upload(String filename, String contentType, byte[] bytes) throws Exception {
		return mvc.perform(admin.apply(multipart("/api/admin/uploads")
				.file(new MockMultipartFile("file", filename, contentType, bytes))));
	}

	@Test
	void 사진을_저장하고_내려줄_경로를_돌려준다() throws Exception {
		String body = upload("photo.png", "image/png", PNG).andExpect(status().isCreated()).andReturn().getResponse()
				.getContentAsString();
		String path = json.readTree(body).path("path").asString();

		assertThat(path).matches("/images/uploads/\\d{4}/\\d{2}/[0-9a-f-]{36}\\.png");
		Path saved = Path.of("build/test-uploads").resolve(path.substring("/images/uploads/".length()));
		assertThat(Files.readAllBytes(saved)).isEqualTo(PNG);

		mvc.perform(get(path))
				.andExpect(status().isOk())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().contentType("image/png"))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
						.string("Cache-Control", org.hamcrest.Matchers.containsString("max-age=31536000")))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().bytes(PNG));
	}

	@Test
	void 형식에_맞지_않거나_없는_사진은_404다() throws Exception {
		// 상위 폴더(..)를 가리키는 주소는 Spring Security 가 먼저 400 으로 거절합니다.
		mvc.perform(get("/images/uploads/2026/12/../../secret.png")).andExpect(status().is4xxClientError());
		mvc.perform(get("/images/uploads/2026/12/not-a-uuid.png")).andExpect(status().isNotFound());
		mvc.perform(get("/images/uploads/2026/12/00000000-0000-0000-0000-000000000000.png"))
				.andExpect(status().isNotFound());
	}

	@Test
	void 형식은_파일_이름이_아니라_내용으로_판단한다() throws Exception {
		byte[] jpeg = { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0x10 };
		upload("no-extension", "application/octet-stream", jpeg).andExpect(status().isCreated())
				.andExpect(jsonPath("$.path").value(org.hamcrest.Matchers.endsWith(".jpg")));

		byte[] webp = "RIFF\0\0\0\0WEBPVP8 ".getBytes(StandardCharsets.US_ASCII);
		upload("a.webp", "image/webp", webp).andExpect(status().isCreated())
				.andExpect(jsonPath("$.path").value(org.hamcrest.Matchers.endsWith(".webp")));
	}

	@Test
	void SVG나_사진이_아닌_파일은_받지_않는다() throws Exception {
		byte[] svg = "<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>"
				.getBytes(StandardCharsets.UTF_8);
		upload("x.svg", "image/svg+xml", svg).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_IMAGE"));
		upload("fake.png", "image/png", "not an image".getBytes(StandardCharsets.UTF_8))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_IMAGE"));
		upload("empty.png", "image/png", new byte[0]).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_IMAGE"));
	}

	@Test
	void 사진이_5MB를_넘으면_받지_않는다() throws Exception {
		byte[] big = Arrays.copyOf(PNG, 5 * 1024 * 1024 + 1);
		upload("big.png", "image/png", big).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("FILE_TOO_LARGE"));

		byte[] exact = Arrays.copyOf(PNG, 5 * 1024 * 1024);
		upload("exact.png", "image/png", exact).andExpect(status().isCreated());
	}

	@Test
	void 로그인하지_않으면_올릴_수_없다() throws Exception {
		String token = AdminSession.fetchCsrfToken(mvc);
		mvc.perform(multipart("/api/admin/uploads").file(new MockMultipartFile("file", "a.png", "image/png", PNG))
				.cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", token)).header("X-XSRF-TOKEN", token))
				.andExpect(status().isUnauthorized());
	}
}
