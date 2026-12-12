package team.delete.notteroom.popup;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PopupRepository extends JpaRepository<Popup, Integer> {

	/** 팝업 한 줄은 테이블을 만들 때 함께 넣으므로 항상 있습니다. */
	default Popup get() {
		return findById(Popup.ID).orElseThrow(() -> new IllegalStateException("popup 에 줄이 없습니다."));
	}
}
