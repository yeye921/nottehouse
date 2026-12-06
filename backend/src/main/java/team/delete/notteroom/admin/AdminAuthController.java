package team.delete.notteroom.admin;

import java.util.List;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import team.delete.notteroom.common.security.SecurityConfig;

/** 관리자 로그인·로그아웃 (A-01, docs/api.md 관리자 로그인) */
@RestController
@RequestMapping("/api/admin")
public class AdminAuthController {

	private final AdminAuthService authService;
	private final SecurityContextRepository contextRepository = new HttpSessionSecurityContextRepository();

	public AdminAuthController(AdminAuthService authService) {
		this.authService = authService;
	}

	public record LoginRequest(String username, String password) {
	}

	public record MeResponse(String username) {
	}

	@PostMapping("/login")
	public MeResponse login(@RequestBody LoginRequest body, HttpServletRequest request, HttpServletResponse response) {
		AdminUser admin = authService.authenticate(body == null ? null : body.username(),
				body == null ? null : body.password());

		// 로그인 전의 세션을 버리고 새로 만듭니다. 로그인 전에 알려진 세션 번호를 이어 쓰지 못하게 하기 위해서입니다.
		HttpSession old = request.getSession(false);
		if (old != null) {
			old.invalidate();
		}
		request.getSession(true);

		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(admin.getUsername(), null,
				List.of(new SimpleGrantedAuthority("ROLE_" + SecurityConfig.ADMIN_ROLE))));
		SecurityContextHolder.setContext(context);
		contextRepository.saveContext(context, request, response);
		return new MeResponse(admin.getUsername());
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

	@GetMapping("/me")
	public MeResponse me(Authentication authentication) {
		return new MeResponse(authentication.getName());
	}

	/** CSRF 토큰 쿠키를 내려줍니다. 토큰을 읽는 순간 쿠키가 응답에 실립니다. */
	@GetMapping("/csrf")
	public ResponseEntity<Void> csrf(CsrfToken token) {
		token.getToken();
		return ResponseEntity.noContent().build();
	}
}
