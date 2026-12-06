package team.delete.notteroom.upload;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import team.delete.notteroom.support.AdminSession;

/** 저장소가 설정되지 않으면(none) 업로드가 503 으로 답합니다. */
@SpringBootTest(properties = "notteroom.uploads.storage=none")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ImageStorageNoneTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	PasswordEncoder encoder;

	@Test
	void 저장소가_없으면_503이다() throws Exception {
		AdminSession.createAdmin(jdbc, encoder);
		AdminSession admin = AdminSession.login(mvc);
		byte[] png = { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n' };
		mvc.perform(admin.apply(multipart("/api/admin/uploads").file(new MockMultipartFile("file", "a.png", "image/png", png))))
				.andExpect(status().isServiceUnavailable())
				.andExpect(jsonPath("$.code").value("UPLOAD_UNAVAILABLE"));
	}
}
