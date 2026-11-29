package team.delete.notteroom.setting;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ShippingSettingApiTest {

	@Autowired
	MockMvc mvc;

	@Test
	void 기본_배송비와_무료배송_기준을_준다() throws Exception {
		mvc.perform(get("/api/settings/shipping"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.shippingFee").value(3000))
				.andExpect(jsonPath("$.freeShippingThreshold").value(50000));
	}
}
