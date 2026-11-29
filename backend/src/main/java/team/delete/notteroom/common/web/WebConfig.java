package team.delete.notteroom.common.web;

import java.nio.file.Path;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

	private final List<String> allowedOrigins;
	private final String imagesDir;

	public WebConfig(@Value("${notteroom.cors.allowed-origins:}") List<String> allowedOrigins,
			@Value("${notteroom.images.dir:}") String imagesDir) {
		this.allowedOrigins = allowedOrigins.stream().filter(origin -> !origin.isBlank()).toList();
		this.imagesDir = imagesDir;
	}

	/** 개발 중 프론트(다른 주소)의 브라우저 요청과 쿠키 전송을 허용합니다. 운영에서는 허용할 주소가 없어 꺼집니다. */
	@Override
	public void addCorsMappings(CorsRegistry registry) {
		if (allowedOrigins.isEmpty()) {
			return;
		}
		registry.addMapping("/api/**")
				.allowedOrigins(allowedOrigins.toArray(String[]::new))
				.allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE")
				.allowCredentials(true);
	}

	/** 사진 폴더가 설정된 경우에만 /images/** 를 그 폴더에서 내려줍니다. */
	@Override
	public void addResourceHandlers(ResourceHandlerRegistry registry) {
		if (imagesDir.isBlank()) {
			return;
		}
		String location = Path.of(imagesDir).toAbsolutePath().normalize().toUri().toString();
		registry.addResourceHandler("/images/**")
				.addResourceLocations(location.endsWith("/") ? location : location + "/");
	}
}
