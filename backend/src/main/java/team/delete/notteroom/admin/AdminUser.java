package team.delete.notteroom.admin;

import java.time.Duration;
import java.time.OffsetDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 관리자 계정 (A-01) */
@Entity
@Table(name = "admin_user")
public class AdminUser {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String username;
	private String passwordHash;
	private int failedLoginCount;
	private OffsetDateTime lockedUntil;
	private OffsetDateTime createdAt;

	protected AdminUser() {
	}

	public AdminUser(String username, String passwordHash) {
		this.username = username;
		this.passwordHash = passwordHash;
		this.createdAt = OffsetDateTime.now();
	}

	public boolean isLocked(OffsetDateTime now) {
		return lockedUntil != null && lockedUntil.isAfter(now);
	}

	/** 실패를 기록합니다. maxFailures 번째 실패에서 잠그고 횟수를 0으로 되돌립니다. */
	void recordFailure(OffsetDateTime now, int maxFailures, Duration lockDuration) {
		failedLoginCount++;
		if (failedLoginCount >= maxFailures) {
			lockedUntil = now.plus(lockDuration);
			failedLoginCount = 0;
		}
	}

	void recordSuccess() {
		failedLoginCount = 0;
		lockedUntil = null;
	}

	public String getUsername() {
		return username;
	}

	String getPasswordHash() {
		return passwordHash;
	}
}
