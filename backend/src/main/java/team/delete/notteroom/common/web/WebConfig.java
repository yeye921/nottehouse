package team.delete.notteroom.common.web;

import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import team.delete.notteroom.upload.ImageStorage;

/** 사진 파일을 내려줍니다. 허용할 다른 주소(CORS)는 SecurityConfig 에 있습니다. */
@Configuration
public class WebConfig implements WebMvcConfigurer {

	private final String imagesDir;
	private final String uploadsDir;

	public WebConfig(@Value("${notteroom.images.dir:}") String imagesDir,
			@Value("${notteroom.uploads.dir:}") String uploadsDir) {
		this.imagesDir = imagesDir;
		this.uploadsDir = uploadsDir;
	}

	/** 폴더가 설정된 경우에만 내려줍니다. /images/uploads/** 는 관리자가 올린 사진, 나머지 /images/** 는 개발용 사진입니다. */
	@Override
	public void addResourceHandlers(ResourceHandlerRegistry registry) {
		if (!uploadsDir.isBlank()) {
			registry.addResourceHandler(ImageStorage.URL_PREFIX + "**").addResourceLocations(location(uploadsDir));
		}
		if (!imagesDir.isBlank()) {
			registry.addResourceHandler("/images/**").addResourceLocations(location(imagesDir));
		}
	}

	private static String location(String dir) {
		String uri = Path.of(dir).toAbsolutePath().normalize().toUri().toString();
		return uri.endsWith("/") ? uri : uri + "/";
	}
}
