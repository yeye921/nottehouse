package team.delete.notteroom.member;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import team.delete.notteroom.common.error.ApiException;

/** 회원 탈퇴 (M-13, docs/api.md 회원 탈퇴) */
@RestController
@RequestMapping("/api/members")
public class MemberAccountController {

	private final MemberAuthService authService;

	public MemberAccountController(MemberAuthService authService) {
		this.authService = authService;
	}

	/** 카카오·네이버 회원은 비밀번호가 없어 본문 없이 보냅니다. */
	public record WithdrawRequest(String password) {
	}

	@DeleteMapping("/me")
	public ResponseEntity<Void> withdraw(@RequestBody(required = false) WithdrawRequest body,
			HttpServletRequest request) {
		long memberId = CurrentMember.id()
				.orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "LOGIN_REQUIRED", "로그인이 필요합니다."));
		authService.withdraw(memberId, body == null ? null : body.password());
		HttpSession session = request.getSession(false);
		if (session != null) {
			session.invalidate();
		}
		SecurityContextHolder.clearContext();
		return ResponseEntity.noContent().build();
	}
}
