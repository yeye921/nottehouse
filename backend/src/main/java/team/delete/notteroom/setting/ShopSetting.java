package team.delete.notteroom.setting;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 쇼핑몰 설정. 한 줄(id = 1)만 있습니다. */
@Entity
@Table(name = "shop_setting")
public class ShopSetting {

	public static final int ID = 1;

	@Id
	private Integer id;

	/** 기본 배송비. 원 단위 정수 */
	private int shippingFee;

	/** 상품 금액이 이 값 이상이면 무료배송 */
	private int freeShippingThreshold;

	protected ShopSetting() {
	}

	public int getShippingFee() {
		return shippingFee;
	}

	public int getFreeShippingThreshold() {
		return freeShippingThreshold;
	}

	/** 관리자 배송비 설정 (A-12) */
	public void update(int shippingFee, int freeShippingThreshold) {
		this.shippingFee = shippingFee;
		this.freeShippingThreshold = freeShippingThreshold;
	}

	/** 쿠폰 적용 전 상품 금액으로 판단한 배송비 (O-05) */
	public int shippingFeeFor(int itemsAmount) {
		return itemsAmount >= freeShippingThreshold ? 0 : shippingFee;
	}
}
