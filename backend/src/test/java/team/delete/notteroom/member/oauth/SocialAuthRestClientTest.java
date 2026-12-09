package team.delete.notteroom.member.oauth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.ObjectMapper;

/** 카카오·네이버 회원 정보 응답을 읽는 부분. 실제 응답 모양은 각 개발자 문서의 예시를 따릅니다. */
class SocialAuthRestClientTest {

	private final ObjectMapper json = new ObjectMapper();

	@Test
	void 카카오_응답에서_번호와_닉네임을_읽는다() {
		SocialUser user = SocialAuthRestClient.kakaoUser(json.readTree("""
				{"id":4012345678,"connected_at":"2026-12-09T00:00:00Z",
				 "kakao_account":{"profile_nickname_needs_agreement":false,"profile":{"nickname":"예원"}}}"""));
		assertThat(user).isEqualTo(new SocialUser("4012345678", "예원"));

		// 닉네임 동의를 받지 못하면 닉네임 없이 가입합니다.
		assertThat(SocialAuthRestClient.kakaoUser(json.readTree("{\"id\":1}"))).isEqualTo(new SocialUser("1", null));
		assertThatThrownBy(() -> SocialAuthRestClient.kakaoUser(json.readTree("{}")))
				.isInstanceOf(SocialAuthClient.SocialAuthException.class);
	}

	@Test
	void 네이버_응답에서_번호와_닉네임을_읽는다() {
		SocialUser user = SocialAuthRestClient.naverUser(json.readTree("""
				{"resultcode":"00","message":"success","response":{"id":"32742776","nickname":"예원"}}"""));
		assertThat(user).isEqualTo(new SocialUser("32742776", "예원"));

		assertThatThrownBy(() -> SocialAuthRestClient.naverUser(json.readTree("""
				{"resultcode":"024","message":"Authentication failed"}""")))
				.isInstanceOf(SocialAuthClient.SocialAuthException.class);
	}
}
