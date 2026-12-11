package team.delete.notteroom.common.security;

import java.io.IOException;
import java.time.Clock;
import java.util.List;
import java.util.Set;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.OncePerRequestFilter;

import team.delete.notteroom.common.error.ErrorResponse;
import team.delete.notteroom.member.MemberRepository;
import team.delete.notteroom.member.WithdrawnMemberFilter;
import tools.jackson.databind.ObjectMapper;

/**
 * 로그인과 접근 권한 (docs/api.md 관리자 공통).
 * 서버 설정으로 막는 곳은 /api/admin/** 입니다. 회원 로그인이 필요한 API는 컨트롤러가 직접 확인합니다(GET /api/auth/me).
 */
@Configuration
public class SecurityConfig {

	public static final String ADMIN_ROLE = "ADMIN";
	public static final String MEMBER_ROLE = "MEMBER";
	private static final String ADMIN_PATH = "/api/admin/";
	private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http, ObjectMapper json, MemberRepository members,
			@Value("${notteroom.rate-limit.per-minute}") int rateLimitPerMinute) throws Exception {
		// CSRF 토큰은 관리자 API의 쓰기 요청에만 요구합니다. 고객 API는 세션 쿠키가 SameSite=Lax 라서
		// 다른 사이트에서 보낸 POST 에 쿠키가 실리지 않습니다. (docs/api.md 회원 공통)
		RequestMatcher adminWrite = request -> request.getRequestURI().startsWith(ADMIN_PATH)
				&& !SAFE_METHODS.contains(request.getMethod());

		http
				.cors(Customizer.withDefaults())
				.addFilterBefore(new RateLimitFilter(rateLimitPerMinute, json, Clock.systemUTC()), CsrfFilter.class)
				.csrf(csrf -> csrf.spa().requireCsrfProtectionMatcher(adminWrite))
				.addFilterAfter(new CsrfCookieFilter(), CsrfFilter.class)
				.addFilterBefore(new WithdrawnMemberFilter(members), AuthorizationFilter.class)
				.authorizeHttpRequests(auth -> auth
						.requestMatchers(HttpMethod.POST, "/api/admin/login", "/api/admin/logout").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/admin/csrf").permitAll()
						.requestMatchers("/api/admin/**").hasRole(ADMIN_ROLE)
						.anyRequest().permitAll())
				.exceptionHandling(handling -> handling
						.authenticationEntryPoint((request, response, e) -> write(json, response,
								HttpStatus.UNAUTHORIZED, "LOGIN_REQUIRED", "로그인이 필요합니다."))
						.accessDeniedHandler((request, response, e) -> {
							if (e instanceof CsrfException) {
								write(json, response, HttpStatus.FORBIDDEN, "CSRF_INVALID", "화면을 새로고침한 뒤 다시 시도해 주세요.");
							}
							else {
								write(json, response, HttpStatus.FORBIDDEN, "FORBIDDEN", "권한이 없습니다.");
							}
						}))
				// 로그인은 AdminAuthController 가 JSON 으로 처리합니다. Spring 의 기본 로그인 화면과 기능은 쓰지 않습니다.
				.formLogin(form -> form.disable())
				.httpBasic(basic -> basic.disable())
				.logout(logout -> logout.disable())
				// 로그인 전 요청을 저장해 두는 기능은 세션을 만들기만 하므로 끕니다.
				.requestCache(cache -> cache.disable())
				// 모든 응답에 "저장하지 말라"는 헤더가 붙으면 상품 사진도 매번 새로 받게 되어 끕니다.
				.headers(headers -> headers.cacheControl(cache -> cache.disable()));
		return http.build();
	}

	@Bean
	PasswordEncoder passwordEncoder() {
		return PasswordEncoderFactories.createDelegatingPasswordEncoder();
	}

	/** 개발 중 프론트(다른 주소)의 브라우저 요청과 쿠키 전송을 허용합니다. 운영에서는 허용할 주소가 없어 꺼집니다. */
	@Bean
	CorsConfigurationSource corsConfigurationSource(
			@Value("${notteroom.cors.allowed-origins:}") List<String> allowedOrigins) {
		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		List<String> origins = allowedOrigins.stream().filter(origin -> !origin.isBlank()).toList();
		if (!origins.isEmpty()) {
			CorsConfiguration config = new CorsConfiguration();
			config.setAllowedOrigins(origins);
			config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
			config.setAllowedHeaders(List.of("*"));
			config.setAllowCredentials(true);
			source.registerCorsConfiguration("/api/**", config);
		}
		return source;
	}

	private static void write(ObjectMapper json, HttpServletResponse response, HttpStatus status, String code,
			String message) throws IOException {
		response.setStatus(status.value());
		response.setContentType(MediaType.APPLICATION_JSON_VALUE);
		response.setCharacterEncoding("UTF-8");
		json.writeValue(response.getOutputStream(), new ErrorResponse(code, message));
	}

	/** 관리자 API 응답마다 CSRF 토큰 쿠키를 내려줍니다. 토큰은 읽어야 쿠키가 만들어집니다. */
	static final class CsrfCookieFilter extends OncePerRequestFilter {

		@Override
		protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
				throws ServletException, IOException {
			if (request.getRequestURI().startsWith(ADMIN_PATH)
					&& request.getAttribute(CsrfToken.class.getName()) instanceof CsrfToken token) {
				token.getToken();
			}
			chain.doFilter(request, response);
		}
	}
}
