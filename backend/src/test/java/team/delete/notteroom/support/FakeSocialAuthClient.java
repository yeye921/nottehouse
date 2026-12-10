package team.delete.notteroom.support;

import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import team.delete.notteroom.member.Member;
import team.delete.notteroom.member.oauth.SocialAuthClient;
import team.delete.notteroom.member.oauth.SocialUser;

/** 테스트에서 실제 카카오·네이버 대신 쓰는 가짜. 테스트가 돌려줄 회원을 정해 둡니다. */
@Component
@Primary
public class FakeSocialAuthClient implements SocialAuthClient {

	public volatile boolean configured;
	/** null 이면 fetchUser 가 실패합니다. */
	public volatile SocialUser user;
	public volatile String lastCode;
	public volatile String lastRedirectUri;

	public void reset() {
		configured = true;
		user = new SocialUser("kakao-1", "예원");
		lastCode = null;
		lastRedirectUri = null;
	}

	@Override
	public boolean isConfigured(Member.Provider provider) {
		return configured;
	}

	@Override
	public String authorizeUrl(Member.Provider provider, String state, String redirectUri) {
		return "https://auth.example/" + provider.name().toLowerCase() + "?state=" + state + "&redirect_uri="
				+ redirectUri;
	}

	@Override
	public SocialUser fetchUser(Member.Provider provider, String code, String state, String redirectUri) {
		lastCode = code;
		lastRedirectUri = redirectUri;
		if (user == null) {
			throw new SocialAuthException("가짜 실패");
		}
		return user;
	}
}
