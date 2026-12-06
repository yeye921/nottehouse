package team.delete.notteroom.common.health;

import java.util.Map;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 서버 상태 확인 (docs/api.md 서버 상태 확인). 회사 서버가 이 응답으로 새 서버를 손님 앞에 내놓을지 정합니다.
 * DB에 닿지 않으면 주문을 받을 수 없으므로 503 으로 답합니다.
 */
@RestController
public class HealthController {

	private final JdbcTemplate jdbc;

	public HealthController(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	@GetMapping("/api/health")
	public ResponseEntity<Map<String, String>> health() {
		try {
			jdbc.queryForObject("select 1", Integer.class);
			return ResponseEntity.ok(Map.of("status", "UP"));
		}
		catch (DataAccessException e) {
			return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("status", "DOWN"));
		}
	}
}
