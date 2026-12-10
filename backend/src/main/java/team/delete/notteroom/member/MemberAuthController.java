package team.delete.notteroom.member;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import team.delete.notteroom.common.error.ApiException;

/** 회원 가입·로그인·로그아웃·아이디 찾기 (M-01~M-06, docs/api.md 회원 공통) */
@RestController
@RequestMapping("/api/auth")
public class MemberAuthController {

	private final MemberAuthService authService;
	private final MemberSession memberSession;

	public MemberAuthController(MemberAuthService authService, MemberSession memberSession) {
		this.authService = authService;
		this.memberSession = memberSession;
	}

	public record AvailableResponse(boolean available) {
	}

	public record Agreements(Boolean terms, Boolean privacy, Boolean age14) {
		public static Agreements orEmpty(Agreements agreements) {
			return agreements == null ? new Agreements(null, null, null) : agreements;
		}
	}

	public record SignupRequest(String loginId, String password, String name, String phone, String email,
			Agreements agreements) {
	}

	public record LoginRequest(String loginId, String password) {
	}

	public record FindIdRequest(String name, String email) {
	}

	public record FindIdResponse(String maskedLoginId) {
	}

	public record MeResponse(String loginId, String name) {
		public static MeResponse of(Member member) {
			return new MeResponse(member.getLoginId(), member.getName());
		}
	}

	/** 로그인 상태 확인 응답. 주문서를 미리 채우도록 연락처를 함께 줍니다. (O-04) */
	public record ProfileResponse(String loginId, String name, String phone, String email, Member.Provider provider) {
		static ProfileResponse of(Member member) {
			return new ProfileResponse(member.getLoginId(), member.getName(), member.getPhone(), member.getEmail(),
					member.getProvider());
		}
	}

	@GetMapping("/check-id")
	public AvailableResponse checkId(@RequestParam(required = false) String loginId) {
		return new AvailableResponse(authService.isAvailable(loginId));
	}

	@PostMapping("/signup")
	public ResponseEntity<MeResponse> signup(@RequestBody SignupRequest body, HttpServletRequest request,
			HttpServletResponse response) {
		if (body == null) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "요청 내용을 다시 확인해 주세요.");
		}
		Agreements agreements = body.agreements() == null ? new Agreements(null, null, null) : body.agreements();
		Member member = authService.signup(new MemberAuthService.SignupCommand(body.loginId(), body.password(),
				body.name(), body.phone(), body.email(), Boolean.TRUE.equals(agreements.terms()),
				Boolean.TRUE.equals(agreements.privacy()), Boolean.TRUE.equals(agreements.age14())));
		memberSession.start(member, request, response);
		return ResponseEntity.status(HttpStatus.CREATED).body(MeResponse.of(member));
	}

	@PostMapping("/login")
	public MeResponse login(@RequestBody LoginRequest body, HttpServletRequest request,
			HttpServletResponse response) {
		Member member = authService.authenticate(body == null ? null : body.loginId(),
				body == null ? null : body.password());
		memberSession.start(member, request, response);
		return MeResponse.of(member);
	}

	/** 아이디 찾기 (M-06) */
	@PostMapping("/id/forgot")
	public FindIdResponse findId(@RequestBody(required = false) FindIdRequest body) {
		return new FindIdResponse(authService.findMaskedLoginId(body == null ? null : body.name(),
				body == null ? null : body.email()));
	}

	@PostMapping("/logout")
	public ResponseEntity<Void> logout(HttpServletRequest request) {
		HttpSession session = request.getSession(false);
		if (session != null) {
			session.invalidate();
		}
		SecurityContextHolder.clearContext();
		return ResponseEntity.noContent().build();
	}

	/** 관리자로만 로그인한 경우에도 "회원 로그인이 필요하다"는 뜻으로 401을 줍니다. */
	@GetMapping("/me")
	public ProfileResponse me(Authentication authentication) {
		return CurrentMember.id(authentication)
				.flatMap(authService::findActive)
				.map(ProfileResponse::of)
				.orElseThrow(MemberAuthController::loginRequired);
	}

	private static ApiException loginRequired() {
		return new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_REQUIRED", "로그인이 필요합니다.");
	}
}
