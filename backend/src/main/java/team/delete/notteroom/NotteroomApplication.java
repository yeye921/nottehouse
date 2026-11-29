package team.delete.notteroom;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class NotteroomApplication {

	public static void main(String[] args) {
		SpringApplication.run(NotteroomApplication.class, args);
	}
}
