package team.delete.notteroom.common.error;

import org.springframework.http.HttpStatus;

/**
 * docs/api.md의 오류 응답으로 나가는 예외. message는 고객에게 그대로 보여줄 수 있는 한국어 문장으로 씁니다.
 */
public class ApiException extends RuntimeException {

	private final HttpStatus status;
	private final String code;

	public ApiException(HttpStatus status, String code, String message) {
		super(message);
		this.status = status;
		this.code = code;
	}

	public HttpStatus status() {
		return status;
	}

	public String code() {
		return code;
	}
}
