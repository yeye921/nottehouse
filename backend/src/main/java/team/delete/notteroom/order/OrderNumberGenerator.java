package team.delete.notteroom.order;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

import org.springframework.stereotype.Component;

/** 주문번호: NR + 날짜 6자리 + 무작위 8자리(영문 대문자·숫자) (O-10) */
@Component
public class OrderNumberGenerator {

	private static final String CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
	private static final int RANDOM_LENGTH = 8;
	private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyMMdd");
	private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

	// 주문번호는 비회원 주문 조회에 쓰이므로 짐작할 수 없는 난수로 만듭니다.
	private final SecureRandom random = new SecureRandom();

	public String generate() {
		StringBuilder number = new StringBuilder("NR").append(LocalDate.now(ZONE).format(DATE));
		for (int i = 0; i < RANDOM_LENGTH; i++) {
			number.append(CHARS.charAt(random.nextInt(CHARS.length())));
		}
		return number.toString();
	}
}
