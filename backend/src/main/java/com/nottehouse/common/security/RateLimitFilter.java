package com.nottehouse.common.security;

import java.io.IOException;
import java.time.Clock;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

import com.nottehouse.common.error.ErrorResponse;
import tools.jackson.databind.ObjectMapper;

/**
 * 주문 조회·취소 신청·반품·교환 신청·관리자 로그인·회원 로그인·아이디 중복 확인·아이디 찾기를 같은 IP에서 1분에 정해진 횟수까지만 받습니다.
 * (spec 13장, docs/api.md 요청 횟수 제한)
 * 서버가 한 대라 메모리에서 셉니다. 서버를 다시 켜면 처음부터 셉니다.
 */
final class RateLimitFilter extends OncePerRequestFilter {

	private static final long WINDOW_MILLIS = 60_000;
	/** 기록이 이만큼 쌓이면 지난 기록을 지웁니다. */
	private static final int CLEANUP_THRESHOLD = 10_000;
	private static final Pattern CANCEL_REQUEST = Pattern.compile("/api/orders/[^/]+/cancel-request");
	private static final Pattern RETURN_REQUEST = Pattern.compile("/api/orders/[^/]+/return-request");
	private static final Pattern RETURN_PHOTOS = Pattern.compile("/api/orders/[^/]+/return-photos");
	/** 반품·교환 사진은 신청 한 번에 3장까지 올리므로 두 배로 받습니다. */
	private static final String RETURN_PHOTOS_GROUP = "return-photos";

	private final int perMinute;
	private final ObjectMapper json;
	private final Clock clock;
	private final Map<String, Window> windows = new ConcurrentHashMap<>();

	private record Window(long start, int count) {
	}

	RateLimitFilter(int perMinute, ObjectMapper json, Clock clock) {
		this.perMinute = perMinute;
		this.json = json;
		this.clock = clock;
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		String group = group(request);
		if (group == null) {
			chain.doFilter(request, response);
			return;
		}
		long now = clock.millis();
		// 운영에서 프록시 뒤에 두면 실제 고객 IP를 넘겨받도록 배포 때 설정합니다. (docs/api.md 미정 사항)
		Window window = windows.compute(group + "|" + request.getRemoteAddr(), (key, previous) ->
				previous == null || now - previous.start() >= WINDOW_MILLIS ? new Window(now, 1)
						: new Window(previous.start(), previous.count() + 1));
		if (windows.size() > CLEANUP_THRESHOLD) {
			cleanup(now);
		}
		int limit = RETURN_PHOTOS_GROUP.equals(group) ? perMinute * 2 : perMinute;
		if (window.count() > limit) {
			long retryAfterSeconds = Math.max(1, (window.start() + WINDOW_MILLIS - now + 999) / 1000);
			response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
			response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfterSeconds));
			response.setContentType(MediaType.APPLICATION_JSON_VALUE);
			response.setCharacterEncoding("UTF-8");
			json.writeValue(response.getOutputStream(),
					new ErrorResponse("TOO_MANY_REQUESTS", "요청이 너무 많습니다. 1분 뒤에 다시 시도해 주세요."));
			return;
		}
		chain.doFilter(request, response);
	}

	/** 제한하는 API면 묶음 이름, 아니면 null. 묶음마다 따로 셉니다. */
	private static String group(HttpServletRequest request) {
		String uri = request.getRequestURI();
		if ("GET".equals(request.getMethod()) && uri.equals("/api/auth/check-id")) {
			return "check-id";
		}
		if (!"POST".equals(request.getMethod())) {
			return null;
		}
		if (uri.equals("/api/auth/login")) {
			return "member-login";
		}
		if (uri.equals("/api/auth/id/forgot")) {
			return "find-id";
		}
		if (uri.equals("/api/orders/lookup")) {
			return "lookup";
		}
		if (uri.equals("/api/admin/login")) {
			return "admin-login";
		}
		if (uri.equals("/api/coupons/register")) {
			return "coupon-register";
		}
		if (CANCEL_REQUEST.matcher(uri).matches()) {
			return "cancel-request";
		}
		if (RETURN_REQUEST.matcher(uri).matches()) {
			return "return-request";
		}
		if (RETURN_PHOTOS.matcher(uri).matches()) {
			return RETURN_PHOTOS_GROUP;
		}
		return null;
	}

	private void cleanup(long now) {
		Iterator<Window> iterator = windows.values().iterator();
		while (iterator.hasNext()) {
			if (now - iterator.next().start() >= WINDOW_MILLIS) {
				iterator.remove();
			}
		}
	}
}
