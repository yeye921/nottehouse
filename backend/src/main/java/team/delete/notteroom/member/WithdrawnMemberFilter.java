package team.delete.notteroom.member;

import java.io.IOException;
import java.util.Optional;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

/**
 * 탈퇴한 회원의 세션을 로그인하지 않은 상태로 바꿉니다. (M-13)
 * 한 기기에서 탈퇴해도 다른 기기의 로그인은 남아 있으므로, 회원 API마다 따로 확인하지 않도록 여기서 한 번에 막습니다.
 */
public class WithdrawnMemberFilter extends OncePerRequestFilter {

	private final MemberRepository members;

	public WithdrawnMemberFilter(MemberRepository members) {
		this.members = members;
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		Optional<Long> memberId = CurrentMember.id();
		if (memberId.isPresent() && !members.existsByIdAndWithdrawnAtIsNull(memberId.get())) {
			HttpSession session = request.getSession(false);
			if (session != null) {
				session.invalidate();
			}
			SecurityContextHolder.clearContext();
		}
		chain.doFilter(request, response);
	}
}
