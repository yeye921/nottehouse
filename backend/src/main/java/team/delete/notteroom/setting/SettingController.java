package team.delete.notteroom.setting;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/settings")
public class SettingController {

	private final ShopSettingRepository settings;

	public SettingController(ShopSettingRepository settings) {
		this.settings = settings;
	}

	/** 배송비 기준 (O-05) */
	@GetMapping("/shipping")
	public ShippingSettingResponse shipping() {
		ShopSetting setting = settings.get();
		return new ShippingSettingResponse(setting.getShippingFee(), setting.getFreeShippingThreshold());
	}
}
