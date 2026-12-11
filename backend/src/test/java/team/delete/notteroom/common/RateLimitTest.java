package team.delete.notteroom.common;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** 요청 횟수 제한 (spec 13장). 확인하기 쉽게 1분에 3회로 줄여 둡니다. */
@SpringBootTest(properties = "notteroom.rate-limit.per-minute=3")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RateLimitTest {

	@Autowired
	MockMvc mvc;

	private static MockHttpServletRequestBuilder lookup(String ip) {
		return post("/api/orders/lookup").contentType(MediaType.APPLICATION_JSON)
				.content("{\"orderNumber\":\"NR000000NOTFOUND\",\"phone\":\"01000000000\"}")
				.with(request -> {
					request.setRemoteAddr(ip);
					return request;
				});
	}

	@Test
	void 같은_IP에서_1분에_정한_횟수를_넘으면_429와_다시_시도할_시간을_준다() throws Exception {
		for (int i = 0; i < 3; i++) {
			mvc.perform(lookup("10.0.0.1")).andExpect(status().isNotFound());
		}
		mvc.perform(lookup("10.0.0.1"))
				.andExpect(status().isTooManyRequests())
				.andExpect(jsonPath("$.code").value("TOO_MANY_REQUESTS"))
				.andExpect(header().string("Retry-After", org.hamcrest.Matchers.matchesPattern("[1-9]\\d?")));

		// 다른 IP와 다른 API는 따로 셉니다.
		mvc.perform(lookup("10.0.0.2")).andExpect(status().isNotFound());
		mvc.perform(post("/api/orders/NR000000NOTFOUND/cancel-request").contentType(MediaType.APPLICATION_JSON)
				.content("{\"phone\":\"01000000000\",\"reason\":\"OTHER\"}")
				.with(request -> {
					request.setRemoteAddr("10.0.0.1");
					return request;
				}))
				.andExpect(status().isNotFound());
	}

	@Test
	void 회원_로그인과_아이디_중복_확인도_제한한다() throws Exception {
		for (int i = 0; i < 3; i++) {
			mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
					.content("{\"loginId\":\"nobody1\",\"password\":\"x\"}")
					.with(request -> {
						request.setRemoteAddr("10.0.0.3");
						return request;
					}))
					.andExpect(status().isUnauthorized());
		}
		mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
				.content("{\"loginId\":\"nobody1\",\"password\":\"x\"}")
				.with(request -> {
					request.setRemoteAddr("10.0.0.3");
					return request;
				}))
				.andExpect(status().isTooManyRequests());

		for (int i = 0; i < 3; i++) {
			mvc.perform(get("/api/auth/check-id")
					.param("loginId", "newbie1")
					.with(request -> {
						request.setRemoteAddr("10.0.0.3");
						return request;
					}))
					.andExpect(status().isOk());
		}
		mvc.perform(get("/api/auth/check-id")
				.param("loginId", "newbie1")
				.with(request -> {
					request.setRemoteAddr("10.0.0.3");
					return request;
				}))
				.andExpect(status().isTooManyRequests());
	}

	@Test
	void 아이디_찾기도_제한한다() throws Exception {
		for (int i = 0; i < 3; i++) {
			mvc.perform(findId("10.0.0.4")).andExpect(status().isNotFound());
		}
		mvc.perform(findId("10.0.0.4")).andExpect(status().isTooManyRequests());
	}

	private static MockHttpServletRequestBuilder findId(String ip) {
		return post("/api/auth/id/forgot").contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"없는사람\",\"email\":\"nobody@example.com\"}")
				.with(request -> {
					request.setRemoteAddr(ip);
					return request;
				});
	}

	@Test
	void 제한하지_않는_API는_세지_않는다() throws Exception {
		for (int i = 0; i < 5; i++) {
			mvc.perform(post("/api/cart/check").contentType(MediaType.APPLICATION_JSON).content("{\"items\":[]}")
					.with(request -> {
						request.setRemoteAddr("10.0.0.9");
						return request;
					}))
					.andExpect(status().isOk());
		}
	}
}
