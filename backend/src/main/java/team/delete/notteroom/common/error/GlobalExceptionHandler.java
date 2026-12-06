package team.delete.notteroom.common.error;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/**
 * 모든 예외를 docs/api.md의 오류 응답 형태로 바꿉니다.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	private static final String INVALID_REQUEST_MESSAGE = "요청 내용을 다시 확인해 주세요.";
	private static final String NOT_FOUND_MESSAGE = "요청하신 내용을 찾을 수 없습니다.";
	private static final String INTERNAL_ERROR_MESSAGE = "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";

	@ExceptionHandler(ApiException.class)
	public ResponseEntity<ErrorResponse> handleApi(ApiException e) {
		return respond(e.status(), e.code(), e.getMessage());
	}

	/** 본문이 JSON이 아니거나 값의 종류가 맞지 않는 경우 */
	@ExceptionHandler({ HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class })
	public ResponseEntity<ErrorResponse> handleUnreadable(Exception e) {
		return respond(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", INVALID_REQUEST_MESSAGE);
	}

	/** 사진이 업로드 크기 제한(application.yml)을 넘은 경우 */
	@ExceptionHandler(MaxUploadSizeExceededException.class)
	public ResponseEntity<ErrorResponse> handleTooLarge(MaxUploadSizeExceededException e) {
		return respond(HttpStatus.BAD_REQUEST, "FILE_TOO_LARGE", "사진은 한 장에 5MB까지 올릴 수 있습니다.");
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<ErrorResponse> handleOthers(Exception e) {
		// 없는 경로, 허용하지 않는 메서드처럼 Spring이 상태 코드를 정해 둔 예외는 그 상태를 따릅니다.
		if (e instanceof org.springframework.web.ErrorResponse known) {
			HttpStatusCode status = known.getStatusCode();
			if (status.value() == HttpStatus.NOT_FOUND.value()) {
				return respond(status, "NOT_FOUND", NOT_FOUND_MESSAGE);
			}
			if (status.is4xxClientError()) {
				return respond(status, "INVALID_REQUEST", INVALID_REQUEST_MESSAGE);
			}
		}
		log.error("처리하지 못한 예외", e);
		return respond(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", INTERNAL_ERROR_MESSAGE);
	}

	private static ResponseEntity<ErrorResponse> respond(HttpStatusCode status, String code, String message) {
		return ResponseEntity.status(status).body(new ErrorResponse(code, message));
	}
}
