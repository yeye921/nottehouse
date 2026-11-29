package team.delete.notteroom.setting;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ShopSettingRepository extends JpaRepository<ShopSetting, Integer> {

	/** 설정 한 줄은 테이블을 만들 때 함께 넣으므로 항상 있습니다. */
	default ShopSetting get() {
		return findById(ShopSetting.ID).orElseThrow(() -> new IllegalStateException("shop_setting 에 설정이 없습니다."));
	}
}
