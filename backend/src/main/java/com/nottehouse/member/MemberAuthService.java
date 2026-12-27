package com.nottehouse.member;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nottehouse.common.error.ApiException;
import com.nottehouse.coupon.CouponService;
import com.nottehouse.coupon.MemberCouponRepository;
import com.nottehouse.wishlist.WishlistRepository;

/** 회원 가입·로그인 (M-01~M-05, docs/api.md 회원 가입·회원 로그인) */
@Service
public class MemberAuthService {

	static final int MAX_FAILURES = 5;
	static final Duration LOCK_DURATION = Duration.ofMinutes(10);

	private static final Pattern LOGIN_ID = Pattern.compile("[a-z][a-z0-9]{3,15}");
	private static final Pattern MOBILE_PHONE = Pattern.compile("01\\d{8,9}");
	private static final Pattern EMAIL = Pattern.compile("[^\\s@]+@[^\\s@]+\\.[^\\s@]+");
	private static final int MIN_PASSWORD = 8;
	private static final int MAX_PASSWORD = 64;
	// 고객이 운영자로 오해할 수 있는 아이디를 막습니다. (M-02)
	private static final Set<String> RESERVED_PARTS = Set.of("admin", "nottehouse");
	private static final Set<String> RESERVED_IDS = Set.of("root", "manager", "master", "system", "operator",
			"support", "help", "staff", "official", "webmaster");

	public record SignupCommand(String loginId, String password, String name, String phone, String email,
			boolean terms, boolean privacy, boolean age14) {
	}

	private final MemberRepository members;
	private final PasswordEncoder passwordEncoder;
	private final WishlistRepository wishlist;
	private final CouponService coupons;
	private final MemberCouponRepository memberCoupons;
	// 없는 아이디여도 비밀번호 비교를 한 번 해서, 응답 시간으로 아이디가 있는지 알 수 없게 합니다.
	private final String dummyHash;

	public MemberAuthService(MemberRepository members, PasswordEncoder passwordEncoder,
			WishlistRepository wishlist, CouponService coupons, MemberCouponRepository memberCoupons) {
		this.coupons = coupons;
		this.memberCoupons = memberCoupons;
		this.members = members;
		this.passwordEncoder = passwordEncoder;
		this.wishlist = wishlist;
		this.dummyHash = passwordEncoder.encode("dummy-password-for-timing");
	}

	/** 쓸 수 있는 아이디인지. 규칙에 맞지 않으면 LOGIN_ID_INVALID 입니다. (M-02) */
	@Transactional(readOnly = true)
	public boolean isAvailable(String loginId) {
		String id = validLoginIdFormat(loginId);
		return !isReserved(id) && !members.existsByLoginId(id);
	}

	@Transactional
	public Member signup(SignupCommand command) {
		String loginId = validLoginIdFormat(command.loginId());
		if (isReserved(loginId)) {
			throw loginIdInvalid();
		}
		String password = command.password() == null ? "" : command.password();
		if (password.length() < MIN_PASSWORD || password.length() > MAX_PASSWORD) {
			throw invalid("비밀번호는 8~64자로 입력해 주세요.");
		}
		String name = text(command.name(), 50, "이름을 확인해 주세요.");
		String phone = matching(command.phone(), MOBILE_PHONE, 11, "휴대폰 번호를 확인해 주세요.");
		String email = matching(command.email(), EMAIL, 100, "이메일 주소를 확인해 주세요.").toLowerCase(Locale.ROOT);
		if (!command.terms() || !command.privacy() || !command.age14()) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "AGREEMENT_REQUIRED", "필수 동의 항목에 동의해 주세요.");
		}
		if (members.existsByLoginId(loginId)) {
			throw loginIdTaken();
		}
		if (members.existsByEmail(email)) {
			throw emailTaken();
		}
		try {
			Member member = members.saveAndFlush(Member.withLoginId(loginId, passwordEncoder.encode(password), name,
					phone, email, OffsetDateTime.now()));
			coupons.issueSignupCoupons(member.getId());
			return member;
		}
		catch (DataIntegrityViolationException e) {
			// 같은 아이디·이메일로 동시에 가입한 경우입니다. 먼저 확인한 쪽과 같은 답을 줍니다.
			throw members.existsByLoginId(loginId) ? loginIdTaken() : emailTaken();
		}
	}

	/**
	 * 아이디·비밀번호를 확인합니다. 5회 연속 실패하면 10분간 잠급니다. (M-05)
	 * 실패 횟수는 예외를 던져도 저장되어야 하므로 ApiException 으로는 되돌리지 않습니다.
	 */
	@Transactional(noRollbackFor = ApiException.class)
	public Member authenticate(String loginId, String password) {
		if (loginId == null || loginId.isBlank() || password == null || password.isEmpty()) {
			throw loginFailed();
		}
		Optional<Member> found = members.findByLoginId(loginId.strip().toLowerCase(Locale.ROOT))
				.filter(member -> !member.isWithdrawn());
		if (found.isEmpty()) {
			passwordEncoder.matches(password, dummyHash);
			throw loginFailed();
		}
		Member member = found.get();
		OffsetDateTime now = OffsetDateTime.now();
		if (member.isLocked(now)) {
			throw locked();
		}
		if (!passwordEncoder.matches(password, member.getPasswordHash())) {
			member.recordFailure(now, MAX_FAILURES, LOCK_DURATION);
			throw member.isLocked(now) ? locked() : loginFailed();
		}
		member.recordSuccess();
		return member;
	}

	/**
	 * 이름·이메일이 일치하는 아이디 회원의 아이디를 가려서 돌려줍니다. (M-06)
	 * 본인 확인 없이 화면에 보여주므로 앞 2자와 마지막 1자만 보입니다.
	 */
	@Transactional(readOnly = true)
	public String findMaskedLoginId(String name, String email) {
		String trimmedName = text(name, 50, "이름을 확인해 주세요.");
		String normalizedEmail = matching(email, EMAIL, 100, "이메일 주소를 확인해 주세요.").toLowerCase(Locale.ROOT);
		return members.findByEmail(normalizedEmail)
				.filter(member -> !member.isWithdrawn())
				.filter(member -> member.getLoginId() != null)
				.filter(member -> trimmedName.equals(member.getName()))
				.map(member -> maskLoginId(member.getLoginId()))
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MEMBER_NOT_FOUND",
						"일치하는 회원 정보가 없습니다."));
	}

	static String maskLoginId(String loginId) {
		return loginId.substring(0, 2) + "*".repeat(loginId.length() - 3) + loginId.substring(loginId.length() - 1);
	}

	/** 카카오·네이버 고유번호로 가입한 회원을 찾습니다. 탈퇴한 회원은 찾지 않습니다. (M-08, M-09) */
	@Transactional(readOnly = true)
	public Optional<Member> findSocial(Member.Provider provider, String providerUserId) {
		return members.findByProviderAndProviderUserIdAndWithdrawnAtIsNull(provider, providerUserId);
	}

	/**
	 * 소셜 가입 마무리 (M-10). 약관 동의만 받습니다.
	 * 다른 창에서 먼저 가입해 이미 있으면 새로 만들지 않고 그 회원을 돌려줍니다.
	 */
	@Transactional
	public Member signupSocial(Member.Provider provider, String providerUserId, String nickname, boolean terms,
			boolean privacy, boolean age14) {
		if (!terms || !privacy || !age14) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "AGREEMENT_REQUIRED", "필수 동의 항목에 동의해 주세요.");
		}
		Optional<Member> existing = findSocial(provider, providerUserId);
		if (existing.isPresent()) {
			return existing.get();
		}
		String name = nickname == null || nickname.isBlank() ? null : nickname.strip();
		if (name != null && name.length() > 50) {
			name = name.substring(0, 50);
		}
		try {
			Member member = members.saveAndFlush(Member.withProvider(provider, providerUserId, name,
					OffsetDateTime.now()));
			coupons.issueSignupCoupons(member.getId());
			return member;
		}
		catch (DataIntegrityViolationException e) {
			// 같은 소셜 계정으로 동시에 가입한 경우입니다. 먼저 만들어진 회원으로 로그인합니다.
			return findSocial(provider, providerUserId).orElseThrow(() -> e);
		}
	}

	/**
	 * 회원 탈퇴 (M-13). 아이디 회원은 비밀번호를 다시 확인합니다. 틀린 횟수는 로그인과 같이 세고 잠급니다.
	 * 실패 횟수는 예외를 던져도 저장되어야 하므로 ApiException 으로는 되돌리지 않습니다.
	 */
	@Transactional(noRollbackFor = ApiException.class)
	public void withdraw(long memberId, String password) {
		Member member = members.findById(memberId)
				.filter(found -> !found.isWithdrawn())
				.orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_REQUIRED", "로그인이 필요합니다."));
		OffsetDateTime now = OffsetDateTime.now();
		if (member.getProvider() == Member.Provider.ID) {
			if (password == null || password.isEmpty()) {
				throw new ApiException(HttpStatus.BAD_REQUEST, "PASSWORD_REQUIRED", "비밀번호를 입력해 주세요.");
			}
			if (member.isLocked(now)) {
				throw locked();
			}
			if (!passwordEncoder.matches(password, member.getPasswordHash())) {
				member.recordFailure(now, MAX_FAILURES, LOCK_DURATION);
				throw member.isLocked(now) ? locked()
						: new ApiException(HttpStatus.UNAUTHORIZED, "PASSWORD_MISMATCH", "비밀번호가 맞지 않습니다.");
			}
		}
		member.withdraw(now);
		wishlist.removeAll(memberId);
		// 쓴 쿠폰은 주문 기록과 이어져 있어 남기고, 안 쓴 쿠폰만 지웁니다.
		memberCoupons.deleteUnused(memberId);
	}

	/** 세션에 담긴 회원 번호로 회원을 찾습니다. 탈퇴했으면 비어 있습니다. */
	@Transactional(readOnly = true)
	public Optional<Member> findActive(long memberId) {
		return members.findById(memberId).filter(member -> !member.isWithdrawn());
	}

	private static String validLoginIdFormat(String loginId) {
		String id = loginId == null ? "" : loginId.strip();
		if (!LOGIN_ID.matcher(id).matches()) {
			throw loginIdInvalid();
		}
		return id;
	}

	private static boolean isReserved(String loginId) {
		return RESERVED_IDS.contains(loginId) || RESERVED_PARTS.stream().anyMatch(loginId::contains);
	}

	private static String text(String value, int maxLength, String message) {
		String trimmed = value == null ? "" : value.strip();
		if (trimmed.isEmpty() || trimmed.length() > maxLength) {
			throw invalid(message);
		}
		return trimmed;
	}

	private static String matching(String value, Pattern pattern, int maxLength, String message) {
		String trimmed = text(value, maxLength, message);
		if (!pattern.matcher(trimmed).matches()) {
			throw invalid(message);
		}
		return trimmed;
	}

	private static ApiException invalid(String message) {
		return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
	}

	private static ApiException loginIdInvalid() {
		return new ApiException(HttpStatus.BAD_REQUEST, "LOGIN_ID_INVALID",
				"아이디는 영문 소문자로 시작하는 영문 소문자·숫자 4~16자로 입력해 주세요.");
	}

	private static ApiException loginIdTaken() {
		return new ApiException(HttpStatus.CONFLICT, "LOGIN_ID_TAKEN", "이미 사용 중인 아이디입니다.");
	}

	private static ApiException emailTaken() {
		return new ApiException(HttpStatus.CONFLICT, "EMAIL_TAKEN", "이미 가입한 이메일입니다.");
	}

	private static ApiException loginFailed() {
		return new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_FAILED", "아이디 또는 비밀번호가 맞지 않습니다.");
	}

	private static ApiException locked() {
		return new ApiException(HttpStatus.TOO_MANY_REQUESTS, "ACCOUNT_LOCKED",
				"로그인에 5회 실패해 잠겼습니다. 10분 뒤에 다시 시도해 주세요.");
	}
}
