package team.delete.notteroom.admin;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 관리자가 한 명도 없으면 환경 변수의 아이디·비밀번호로 첫 계정을 만듭니다.
 * 관리자 가입 화면이 없어서, 비밀번호를 코드나 저장소에 두지 않고 계정을 만드는 방법이 이것뿐입니다.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);
	static final int MIN_PASSWORD_LENGTH = 10;

	private final AdminUserRepository admins;
	private final PasswordEncoder passwordEncoder;
	private final String username;
	private final String password;

	public AdminBootstrap(AdminUserRepository admins, PasswordEncoder passwordEncoder,
			@Value("${notteroom.admin.initial-username:}") String username,
			@Value("${notteroom.admin.initial-password:}") String password) {
		this.admins = admins;
		this.passwordEncoder = passwordEncoder;
		this.username = username;
		this.password = password;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (admins.count() > 0) {
			return;
		}
		if (username.isBlank() || password.isBlank()) {
			log.warn("관리자 계정이 없습니다. ADMIN_INITIAL_USERNAME, ADMIN_INITIAL_PASSWORD 를 넣고 서버를 다시 켜면 만들어집니다.");
			return;
		}
		if (password.length() < MIN_PASSWORD_LENGTH) {
			log.warn("ADMIN_INITIAL_PASSWORD 가 {}자보다 짧아 관리자 계정을 만들지 않았습니다.", MIN_PASSWORD_LENGTH);
			return;
		}
		admins.save(new AdminUser(username.strip(), passwordEncoder.encode(password)));
		log.info("첫 관리자 계정 {} 을 만들었습니다.", username.strip());
	}
}
