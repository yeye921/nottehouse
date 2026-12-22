package com.nottehouse;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class NottehouseApplication {

	public static void main(String[] args) {
		SpringApplication.run(NottehouseApplication.class, args);
	}
}
