package team.delete.notteroom.member.oauth;

import java.io.Serializable;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;
import java.util.Optional;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import team.delete.notteroom.common.error.ApiException;
import team.delete.notteroom.member.Member;
import team.delete.notteroom.member.MemberAuthController.Agreements;
import team.delete.notteroom.member.MemberAuthController.MeResponse;
import team.delete.notteroom.member.MemberAuthService;
import team.delete.notteroom.member.MemberSession;

/** 카카오·네이버 로그인 시작·복귀·가입 마무리 (M-08~M-10, docs/api.md 소셜 로그인) */
@RestController
@RequestMapping("/api/auth/oauth")
public class SocialLoginController {

	private static final Logger log = LoggerFactory.getLogger(SocialLoginController.class);

	static final String STATE_KEY = "oauth.state";
	static final String PENDING_KEY = "oauth.pending";
	static final Duration PENDING_TTL = Duration.ofMinutes(10);

	private static final SecureRandom RANDOM = new SecureRandom();

	/** 시작할 때 세션에 두는 값. 복귀할 때 같은 브라우저에서 시작한 요청인지 확인합니다. */
	record StartedLogin(Member.Provider provider, String state, String next) implements Serializable {
	}

	/** 처음 온 사람의 가입 대기 정보 */
	record PendingSignup(Member.Provider provider, String providerUserId, String nickname, String next,
			Instant expiresAt) implements Serializable {
	}

	public record PendingResponse(Member.Provider provider, String nickname, String next) {
	}

	public record CompleteRequest(Agreements agreements) {
	}

	private final SocialAuthClient client;
	private final MemberAuthService authService;
	private final MemberSession memberSession;
	private final String siteUrl;

	public SocialLoginController(SocialAuthClient client, MemberAuthService authService, MemberSession memberSession,
			@Value("${notteroom.oauth.site-url}") String siteUrl) {
		this.client = client;
		this.authService = authService;
		this.memberSession = memberSession;
		this.siteUrl = siteUrl.endsWith("/") ? siteUrl.substring(0, siteUrl.length() - 1) : siteUrl;
	}

	@GetMapping("/{provider}")
	public ResponseEntity<Void> start(@PathVariable String provider, @RequestParam(required = false) String next,
			HttpServletRequest request) {
		Optional<Member.Provider> found = parse(provider);
		if (found.isEmpty()) {
			return redirect("/login?error=social_failed");
		}
		Member.Provider p = found.get();
		if (siteUrl.isEmpty() || !client.isConfigured(p)) {
			return redirect("/login?error=social_unavailable");
		}
		String state = randomState();
		request.getSession(true).setAttribute(STATE_KEY, new StartedLogin(p, state, safeNext(next)));
		return redirect(client.authorizeUrl(p, state, redirectUri(p)));
	}

	@GetMapping("/{provider}/callback")
	public ResponseEntity<Void> callback(@PathVariable String provider, @RequestParam(required = false) String code,
			@RequestParam(required = false) String state, @RequestParam(required = false) String error,
			HttpServletRequest request, HttpServletResponse response) {
		HttpSession session = request.getSession(false);
		Object saved = session == null ? null : session.getAttribute(STATE_KEY);
		if (session != null) {
			// 한 번 쓴 state 는 다시 쓰지 못하게 바로 지웁니다.
			session.removeAttribute(STATE_KEY);
		}
		if (error != null) {
			return redirect("/login?error=social_canceled");
		}
		Optional<Member.Provider> p = parse(provider);
		if (!(saved instanceof StartedLogin started) || p.isEmpty() || started.provider() != p.get() || state == null
				|| !state.equals(started.state()) || code == null || code.isBlank()) {
			return redirect("/login?error=social_failed");
		}

		SocialUser user;
		try {
			user = client.fetchUser(started.provider(), code, state, redirectUri(started.provider()));
		}
		catch (SocialAuthClient.SocialAuthException e) {
			log.warn("소셜 로그인 실패: {}", e.getMessage(), e);
			return redirect("/login?error=social_failed");
		}

		Optional<Member> member = authService.findSocial(started.provider(), user.id());
		if (member.isPresent()) {
			memberSession.start(member.get(), request, response);
			return redirect(started.next());
		}
		session.setAttribute(PENDING_KEY, new PendingSignup(started.provider(), user.id(), user.nickname(),
				started.next(), Instant.now().plus(PENDING_TTL)));
		return redirect("/signup/social");
	}

	@GetMapping("/pending")
	public PendingResponse pending(HttpServletRequest request) {
		PendingSignup pending = pendingSignup(request);
		return new PendingResponse(pending.provider(), pending.nickname(), pending.next());
	}

	@PostMapping("/complete")
	public ResponseEntity<MeResponse> complete(@RequestBody(required = false) CompleteRequest body,
			HttpServletRequest request, HttpServletResponse response) {
		PendingSignup pending = pendingSignup(request);
		Agreements agreements = Agreements.orEmpty(body == null ? null : body.agreements());
		Member member = authService.signupSocial(pending.provider(), pending.providerUserId(), pending.nickname(),
				Boolean.TRUE.equals(agreements.terms()), Boolean.TRUE.equals(agreements.privacy()),
				Boolean.TRUE.equals(agreements.age14()));
		// 세션을 새로 만들므로 가입 대기 정보도 함께 사라집니다.
		memberSession.start(member, request, response);
		return ResponseEntity.status(HttpStatus.CREATED).body(MeResponse.of(member));
	}

	private static PendingSignup pendingSignup(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		Object value = session == null ? null : session.getAttribute(PENDING_KEY);
		if (!(value instanceof PendingSignup pending) || pending.expiresAt().isBefore(Instant.now())) {
			throw new ApiException(HttpStatus.NOT_FOUND, "SOCIAL_SIGNUP_EXPIRED",
					"가입 시간이 지났습니다. 다시 로그인해 주세요.");
		}
		return pending;
	}

	private String redirectUri(Member.Provider provider) {
		return siteUrl + "/api/auth/oauth/" + provider.name().toLowerCase(Locale.ROOT) + "/callback";
	}

	private static Optional<Member.Provider> parse(String provider) {
		return switch (provider == null ? "" : provider) {
			case "kakao" -> Optional.of(Member.Provider.KAKAO);
			case "naver" -> Optional.of(Member.Provider.NAVER);
			default -> Optional.empty();
		};
	}

	/** 우리 사이트 안의 경로만 받습니다. 다른 사이트로 보내는 데 쓰이지 않게 하기 위해서입니다. */
	static String safeNext(String next) {
		if (next == null || !next.startsWith("/") || next.startsWith("//") || next.contains("\\")
				|| next.chars().anyMatch(Character::isISOControl)) {
			return "/";
		}
		return next;
	}

	private static String randomState() {
		byte[] bytes = new byte[24];
		RANDOM.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	private static ResponseEntity<Void> redirect(String location) {
		return ResponseEntity.status(HttpStatus.FOUND).header(HttpHeaders.LOCATION, location).build();
	}
}
