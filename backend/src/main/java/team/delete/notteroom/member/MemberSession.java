package team.delete.notteroom.member;

import java.util.List;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;

import team.delete.notteroom.common.security.SecurityConfig;

/** 회원 로그인 세션을 만듭니다. 아이디 로그인과 소셜 로그인이 함께 씁니다. (docs/api.md 회원 공통) */
@Component
public class MemberSession {

	private final SecurityContextRepository contextRepository = new HttpSessionSecurityContextRepository();

	public void start(Member member, HttpServletRequest request, HttpServletResponse response) {
		// 로그인 전의 세션을 버리고 새로 만듭니다. 로그인 전에 알려진 세션 번호를 이어 쓰지 못하게 하기 위해서입니다.
		HttpSession old = request.getSession(false);
		if (old != null) {
			old.invalidate();
		}
		request.getSession(true);

		// 아이디는 소셜 회원에게 없으므로 세션에는 회원 번호를 담습니다.
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(String.valueOf(member.getId()),
				null, List.of(new SimpleGrantedAuthority("ROLE_" + SecurityConfig.MEMBER_ROLE))));
		SecurityContextHolder.setContext(context);
		contextRepository.saveContext(context, request, response);
	}
}
