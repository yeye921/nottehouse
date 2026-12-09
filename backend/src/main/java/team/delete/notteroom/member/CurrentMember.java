package team.delete.notteroom.member;

import java.util.Optional;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import team.delete.notteroom.common.security.SecurityConfig;

/** 지금 요청을 보낸 회원의 번호. 비회원이거나 관리자로만 로그인했으면 비어 있습니다. */
public final class CurrentMember {

	private static final String MEMBER_AUTHORITY = "ROLE_" + SecurityConfig.MEMBER_ROLE;

	private CurrentMember() {
	}

	public static Optional<Long> id() {
		return id(SecurityContextHolder.getContext().getAuthentication());
	}

	static Optional<Long> id(Authentication authentication) {
		if (authentication == null || authentication.getAuthorities().stream()
				.noneMatch(authority -> MEMBER_AUTHORITY.equals(authority.getAuthority()))) {
			return Optional.empty();
		}
		// 회원 세션에는 회원 번호를 담습니다. (MemberAuthController)
		return Optional.of(Long.parseLong(authentication.getName()));
	}
}
