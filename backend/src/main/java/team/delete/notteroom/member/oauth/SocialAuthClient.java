package team.delete.notteroom.member.oauth;

import team.delete.notteroom.member.Member;

/** 카카오·네이버 로그인 연결. 테스트에서는 가짜로 바꿉니다. */
public interface SocialAuthClient {

	/** 키가 설정되어 있어 쓸 수 있는지 */
	boolean isConfigured(Member.Provider provider);

	/** 카카오·네이버 로그인 화면 주소 */
	String authorizeUrl(Member.Provider provider, String state, String redirectUri);

	/**
	 * 받은 인가 코드로 토큰을 받아 회원 정보를 가져옵니다.
	 * @throws SocialAuthException 카카오·네이버가 거절했거나 응답을 받지 못함
	 */
	SocialUser fetchUser(Member.Provider provider, String code, String state, String redirectUri);

	class SocialAuthException extends RuntimeException {
		public SocialAuthException(String message) {
			super(message);
		}

		public SocialAuthException(String message, Throwable cause) {
			super(message, cause);
		}
	}
}
