package team.delete.notteroom.admin;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class AdminBootstrapTest {

	@Autowired
	AdminUserRepository admins;

	@Autowired
	PasswordEncoder encoder;

	@Autowired
	JdbcTemplate jdbc;

	@BeforeEach
	void setUp() {
		jdbc.update("delete from admin_user");
	}

	private void run(String username, String password) {
		new AdminBootstrap(admins, encoder, username, password).run(null);
	}

	@Test
	void 관리자가_없으면_환경_변수로_첫_계정을_만들고_비밀번호는_해시로_저장한다() {
		run(" owner ", "long-enough-password");

		String hash = jdbc.queryForObject("select password_hash from admin_user where username = 'owner'", String.class);
		assertThat(hash).isNotEqualTo("long-enough-password");
		assertThat(encoder.matches("long-enough-password", hash)).isTrue();
	}

	@Test
	void 관리자가_이미_있으면_만들지_않는다() {
		run("owner", "long-enough-password");
		run("second", "another-long-password");

		assertThat(admins.count()).isEqualTo(1);
	}

	@Test
	void 값이_없거나_비밀번호가_짧으면_만들지_않는다() {
		run("", "");
		run("owner", "short");

		assertThat(admins.count()).isZero();
	}
}
