package team.delete.notteroom.popup;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 첫 화면 팝업. 한 줄(id = 1)만 있습니다. (P-13, A-16) */
@Entity
@Table(name = "popup")
public class Popup {

	public static final int ID = 1;

	@Id
	private Integer id;

	private boolean enabled;

	/** 사진 업로드로 받은 /images/uploads/... 주소 */
	private String imagePath;

	/** 그림을 누르면 갈 주소. 없을 수 있습니다. */
	private String linkUrl;

	protected Popup() {
	}

	public boolean isEnabled() {
		return enabled;
	}

	public String getImagePath() {
		return imagePath;
	}

	public String getLinkUrl() {
		return linkUrl;
	}

	/** 손님에게 보일지. 그림 없이 켜진 상태는 DB가 막지만 한 번 더 확인합니다. */
	public boolean isVisible() {
		return enabled && imagePath != null;
	}

	public void update(boolean enabled, String imagePath, String linkUrl) {
		this.enabled = enabled;
		this.imagePath = imagePath;
		this.linkUrl = linkUrl;
	}
}
