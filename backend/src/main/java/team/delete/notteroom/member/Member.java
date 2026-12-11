package team.delete.notteroom.member;

import java.time.Duration;
import java.time.OffsetDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 고객 회원 (M-01~M-13) */
@Entity
@Table(name = "member")
public class Member {

	public enum Provider {
		ID, KAKAO, NAVER
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String loginId;
	private String passwordHash;
	private String name;
	private String phone;
	private String email;

	@Enumerated(EnumType.STRING)
	private Provider provider;

	private String providerUserId;
	private int failedLoginCount;
	private OffsetDateTime lockedUntil;
	private OffsetDateTime agreedAt;
	private OffsetDateTime createdAt;
	private OffsetDateTime withdrawnAt;

	protected Member() {
	}

	/** 아이디로 가입한 회원 (M-01) */
	static Member withLoginId(String loginId, String passwordHash, String name, String phone, String email,
			OffsetDateTime now) {
		Member member = new Member();
		member.loginId = loginId;
		member.passwordHash = passwordHash;
		member.name = name;
		member.phone = phone;
		member.email = email;
		member.provider = Provider.ID;
		member.agreedAt = now;
		member.createdAt = now;
		return member;
	}

	/** 카카오·네이버로 가입한 회원 (M-10). 아이디·비밀번호·이메일은 없고, 닉네임을 이름 칸에 둡니다. */
	static Member withProvider(Provider provider, String providerUserId, String nickname, OffsetDateTime now) {
		Member member = new Member();
		member.provider = provider;
		member.providerUserId = providerUserId;
		member.name = nickname;
		member.agreedAt = now;
		member.createdAt = now;
		return member;
	}

	boolean isLocked(OffsetDateTime now) {
		return lockedUntil != null && lockedUntil.isAfter(now);
	}

	/** 실패를 기록합니다. maxFailures 번째 실패에서 잠그고 횟수를 0으로 되돌립니다. 관리자 로그인과 같은 방식입니다. */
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

	/** 개인정보 칸을 모두 비우고 탈퇴 시각만 남깁니다. 같은 아이디·이메일·소셜 계정으로 다시 가입할 수 있게 됩니다. (M-13) */
	void withdraw(OffsetDateTime now) {
		loginId = null;
		passwordHash = null;
		name = null;
		phone = null;
		email = null;
		providerUserId = null;
		failedLoginCount = 0;
		lockedUntil = null;
		withdrawnAt = now;
	}

	boolean isWithdrawn() {
		return withdrawnAt != null;
	}

	public Long getId() {
		return id;
	}

	public String getLoginId() {
		return loginId;
	}

	String getPasswordHash() {
		return passwordHash;
	}

	public String getName() {
		return name;
	}

	public String getPhone() {
		return phone;
	}

	public String getEmail() {
		return email;
	}

	public Provider getProvider() {
		return provider;
	}
}
