package team.delete.notteroom.popup;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import team.delete.notteroom.common.error.ApiException;

/** 관리자 팝업 관리 (A-16) */
@RestController
@RequestMapping("/api/admin/popup")
public class AdminPopupController {

	static final int MAX_URL_LENGTH = 500;
	private static final String UPLOAD_PREFIX = "/images/uploads/";

	private final PopupRepository popups;

	public AdminPopupController(PopupRepository popups) {
		this.popups = popups;
	}

	public record PopupRequest(Boolean enabled, String imageUrl, String linkUrl) {
	}

	public record AdminPopupResponse(boolean enabled, String imageUrl, String linkUrl) {
		static AdminPopupResponse of(Popup popup) {
			return new AdminPopupResponse(popup.isEnabled(), popup.getImagePath(), popup.getLinkUrl());
		}
	}

	@GetMapping
	public AdminPopupResponse get() {
		return AdminPopupResponse.of(popups.get());
	}

	@PutMapping
	@Transactional
	public AdminPopupResponse update(@RequestBody PopupRequest request) {
		if (request == null || request.enabled() == null) {
			throw invalid("팝업을 켤지 정해 주세요.");
		}
		String imageUrl = blankToNull(request.imageUrl());
		String linkUrl = blankToNull(request.linkUrl());
		Popup popup = popups.get();
		// 다른 사이트의 그림이나 경로를 거슬러 올라가는 주소는 받지 않습니다.
		// 이미 저장된 그림은 그대로 둘 수 있게 합니다(개발 서버 임시 팝업은 /curation/... 그림을 씁니다).
		if (imageUrl != null && !imageUrl.equals(popup.getImagePath())
				&& (!imageUrl.startsWith(UPLOAD_PREFIX) || imageUrl.contains("..")
						|| imageUrl.length() > MAX_URL_LENGTH)) {
			throw invalid("팝업 그림을 다시 올려 주세요.");
		}
		if (request.enabled() && imageUrl == null) {
			throw invalid("팝업 그림을 올려야 켤 수 있습니다.");
		}
		if (linkUrl != null && (!isAllowedLink(linkUrl) || linkUrl.length() > MAX_URL_LENGTH)) {
			throw invalid("주소는 /로 시작하는 사이트 안 주소나 https://로 시작하는 주소로 입력해 주세요.");
		}
		popup.update(request.enabled(), imageUrl, linkUrl);
		return AdminPopupResponse.of(popup);
	}

	/** 사이트 안 주소(/...)나 https 주소만. //로 시작하면 다른 사이트로 가므로 막습니다. */
	private static boolean isAllowedLink(String url) {
		if (url.chars().anyMatch(Character::isWhitespace)) {
			return false;
		}
		return (url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\"))
				|| (url.startsWith("https://") && url.length() > "https://".length());
	}

	private static String blankToNull(String value) {
		return value == null || value.isBlank() ? null : value.strip();
	}

	private static ApiException invalid(String message) {
		return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
	}
}
