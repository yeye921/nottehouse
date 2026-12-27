package com.nottehouse.member.oauth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/**
 * 점검 4. 소셜 로그인 뒤 돌아갈 경로(next)가 다른 사이트로 새지 않는지 확인합니다.
 * 시작·복귀 흐름 전체와 state 위조·재사용은 SocialLoginApiTest 가 확인합니다.
 */
class SafeNextVerificationTest {

	@Test
	void 다른_사이트로_보내는_경로는_첫_화면으로_바꾼다() {
		String[] unsafe = { "https://evil.example", "//evil.example", "/\\evil.example", "\\\\evil.example",
				"/\tevil", "/\r\nSet-Cookie:x=1", "javascript:alert(1)", "evil.example", "" , null };
		for (String next : unsafe) {
			assertThat(SocialLoginController.safeNext(next)).as(String.valueOf(next)).isEqualTo("/");
		}
	}

	@Test
	void 우리_사이트_안의_경로는_그대로_둔다() {
		for (String next : new String[] { "/", "/mypage", "/checkout?from=cart", "/products/1#reviews" }) {
			assertThat(SocialLoginController.safeNext(next)).isEqualTo(next);
		}
	}
}
