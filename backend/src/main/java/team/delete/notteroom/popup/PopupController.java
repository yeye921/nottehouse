package team.delete.notteroom.popup;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 첫 화면 팝업 (P-13) */
@RestController
@RequestMapping("/api/popup")
public class PopupController {

	private final PopupRepository popups;

	public PopupController(PopupRepository popups) {
		this.popups = popups;
	}

	/** docs/api.md "첫 화면 팝업"의 응답 */
	public record PopupResponse(String imageUrl, String linkUrl) {
	}

	@GetMapping
	public ResponseEntity<PopupResponse> get() {
		Popup popup = popups.get();
		if (!popup.isVisible()) {
			return ResponseEntity.noContent().build();
		}
		return ResponseEntity.ok(new PopupResponse(popup.getImagePath(), popup.getLinkUrl()));
	}
}
