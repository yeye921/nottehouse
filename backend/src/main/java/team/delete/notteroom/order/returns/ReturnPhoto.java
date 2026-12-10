package team.delete.notteroom.order.returns;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 반품·교환 신청에 붙인 사진의 저장 위치 */
@Entity
@Table(name = "return_photo")
public class ReturnPhoto {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private Long returnRequestId;
	private String photoKey;
	private int displayOrder;

	protected ReturnPhoto() {
	}

	ReturnPhoto(Long returnRequestId, String photoKey, int displayOrder) {
		this.returnRequestId = returnRequestId;
		this.photoKey = photoKey;
		this.displayOrder = displayOrder;
	}

	public Long getReturnRequestId() {
		return returnRequestId;
	}

	public String getPhotoKey() {
		return photoKey;
	}
}
