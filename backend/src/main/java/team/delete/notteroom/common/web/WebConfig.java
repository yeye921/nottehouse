package team.delete.notteroom.common.web;

import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * PC 개발용 테스트 사진(/images/products/...)을 폴더에서 내려줍니다.
 * 관리자가 올린 사진(/images/uploads/...)은 ImageController 가 내려줍니다.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

	private final String imagesDir;

	public WebConfig(@Value("${notteroom.images.dir:}") String imagesDir) {
		this.imagesDir = imagesDir;
	}

	@Override
	public void addResourceHandlers(ResourceHandlerRegistry registry) {
		if (imagesDir.isBlank()) {
			return;
		}
		String location = Path.of(imagesDir).toAbsolutePath().normalize().toUri().toString();
		registry.addResourceHandler("/images/**").addResourceLocations(location.endsWith("/") ? location : location + "/");
	}
}
