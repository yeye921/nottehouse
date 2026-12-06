package team.delete.notteroom.setting;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import team.delete.notteroom.common.error.ApiException;

/** 관리자 배송비 설정 (A-12) */
@RestController
@RequestMapping("/api/admin/settings")
public class AdminSettingController {

	static final int MAX_SHIPPING_FEE = 100_000;
	static final int MAX_FREE_SHIPPING_THRESHOLD = 10_000_000;

	private final ShopSettingRepository settings;

	public AdminSettingController(ShopSettingRepository settings) {
		this.settings = settings;
	}

	public record SettingsRequest(Integer shippingFee, Integer freeShippingThreshold) {
	}

	@GetMapping
	public ShippingSettingResponse get() {
		ShopSetting setting = settings.get();
		return new ShippingSettingResponse(setting.getShippingFee(), setting.getFreeShippingThreshold());
	}

	@PutMapping
	@Transactional
	public ShippingSettingResponse update(@RequestBody SettingsRequest request) {
		if (request == null || request.shippingFee() == null || request.shippingFee() < 0
				|| request.shippingFee() > MAX_SHIPPING_FEE) {
			throw invalid("기본 배송비는 0원~100,000원으로 입력해 주세요.");
		}
		if (request.freeShippingThreshold() == null || request.freeShippingThreshold() < 0
				|| request.freeShippingThreshold() > MAX_FREE_SHIPPING_THRESHOLD) {
			throw invalid("무료배송 기준 금액은 0원~10,000,000원으로 입력해 주세요.");
		}
		ShopSetting setting = settings.get();
		setting.update(request.shippingFee(), request.freeShippingThreshold());
		return new ShippingSettingResponse(setting.getShippingFee(), setting.getFreeShippingThreshold());
	}

	private static ApiException invalid(String message) {
		return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", message);
	}
}
