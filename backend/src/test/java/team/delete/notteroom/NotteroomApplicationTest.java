package team.delete.notteroom;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** 서버 전체가 뜨는지 확인합니다. 개발 DB가 켜져 있어야 통과합니다(README 참고). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class NotteroomApplicationTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	JdbcTemplate jdbc;

	@Test
	void 테스트는_test_스키마에_붙는다() {
		assertThat(jdbc.queryForObject("select current_schema()", String.class)).isEqualTo("test");
	}

	@Test
	void 없는_경로는_오류_응답_형태로_나온다() throws Exception {
		mvc.perform(get("/api/no-such-path"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("NOT_FOUND"))
				.andExpect(jsonPath("$.message").isNotEmpty());
	}
}
