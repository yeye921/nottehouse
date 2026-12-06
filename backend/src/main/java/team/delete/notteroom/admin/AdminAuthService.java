package team.delete.notteroom.admin;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import team.delete.notteroom.common.error.ApiException;

@Service
public class AdminAuthService {

	static final int MAX_FAILURES = 5;
	static final Duration LOCK_DURATION = Duration.ofMinutes(10);

	private final AdminUserRepository admins;
	private final PasswordEncoder passwordEncoder;
	// 없는 아이디여도 비밀번호 비교를 한 번 해서, 응답 시간으로 아이디가 있는지 알 수 없게 합니다.
	private final String dummyHash;

	public AdminAuthService(AdminUserRepository admins, PasswordEncoder passwordEncoder) {
		this.admins = admins;
		this.passwordEncoder = passwordEncoder;
		this.dummyHash = passwordEncoder.encode("dummy-password-for-timing");
	}

	/**
	 * 아이디·비밀번호를 확인합니다. 5회 연속 실패하면 10분간 잠급니다. (A-01)
	 * 실패 횟수는 예외를 던져도 저장되어야 하므로 ApiException 으로는 되돌리지 않습니다.
	 */
	@Transactional(noRollbackFor = ApiException.class)
	public AdminUser authenticate(String username, String password) {
		if (username == null || username.isBlank() || password == null || password.isEmpty()) {
			throw loginFailed();
		}
		Optional<AdminUser> found = admins.findByUsername(username.strip());
		if (found.isEmpty()) {
			passwordEncoder.matches(password, dummyHash);
			throw loginFailed();
		}
		AdminUser admin = found.get();
		OffsetDateTime now = OffsetDateTime.now();
		if (admin.isLocked(now)) {
			throw locked();
		}
		if (!passwordEncoder.matches(password, admin.getPasswordHash())) {
			admin.recordFailure(now, MAX_FAILURES, LOCK_DURATION);
			throw admin.isLocked(now) ? locked() : loginFailed();
		}
		admin.recordSuccess();
		return admin;
	}

	private static ApiException loginFailed() {
		return new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_FAILED", "아이디 또는 비밀번호가 맞지 않습니다.");
	}

	private static ApiException locked() {
		return new ApiException(HttpStatus.TOO_MANY_REQUESTS, "ACCOUNT_LOCKED",
				"로그인에 5회 실패해 잠겼습니다. 10분 뒤에 다시 시도해 주세요.");
	}
}
