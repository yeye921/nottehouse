package team.delete.notteroom.setting;

/** docs/api.md "배송비 기준"의 응답 */
public record ShippingSettingResponse(int shippingFee, int freeShippingThreshold) {
}
