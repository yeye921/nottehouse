package com.nottehouse.coupon;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

/** 쿠폰. "지금 이 상태일 때만 바꾼다"를 한 문장으로 쓰는 곳이 많아 SQL 로 다룹니다. */
@Repository
public class CouponRepository {

	public record Coupon(long id, String name, CouponType type, String code, Integer discountAmount,
			int minOrderAmount, LocalDate startDate, LocalDate endDate, Integer validDays, boolean signupAutoIssue,
			boolean stopped, OffsetDateTime createdAt) {

		/** 오늘 코드 등록·가입 자동 지급을 받을 수 있는지 (CP-05, CP-06, CP-10) */
		boolean issuableOn(LocalDate today) {
			return !stopped && !today.isBefore(startDate) && !today.isAfter(endDate);
		}

		/** 오늘 받으면 쓸 수 있는 마지막 날. 받은 날이 1일째입니다. (CP-07) */
		LocalDate expiresOnIfIssued(LocalDate today) {
			return validDays == null ? endDate : today.plusDays(validDays - 1L);
		}
	}

	public record Counted(Coupon coupon, int issuedCount, int usedCount) {
	}

	public record NewCoupon(String name, CouponType type, String code, Integer discountAmount, int minOrderAmount,
			LocalDate startDate, LocalDate endDate, Integer validDays, boolean signupAutoIssue) {
	}

	private static final String COLUMNS = """
			c.id, c.name, c.type, c.code, c.discount_amount, c.min_order_amount, c.start_date, c.end_date,
			c.valid_days, c.signup_auto_issue, c.stopped, c.created_at
			""";

	private final JdbcTemplate jdbc;

	public CouponRepository(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	public long insert(NewCoupon coupon) {
		GeneratedKeyHolder key = new GeneratedKeyHolder();
		jdbc.update(connection -> {
			var statement = connection.prepareStatement("""
					insert into coupon (name, type, code, discount_amount, min_order_amount, start_date, end_date,
						valid_days, signup_auto_issue)
					values (?, ?, ?, ?, ?, ?, ?, ?, ?)
					""", new String[] { "id" });
			statement.setString(1, coupon.name());
			statement.setString(2, coupon.type().name());
			statement.setString(3, coupon.code());
			statement.setObject(4, coupon.discountAmount());
			statement.setInt(5, coupon.minOrderAmount());
			statement.setObject(6, coupon.startDate());
			statement.setObject(7, coupon.endDate());
			statement.setObject(8, coupon.validDays());
			statement.setBoolean(9, coupon.signupAutoIssue());
			return statement;
		}, key);
		return key.getKey().longValue();
	}

	public boolean existsByCode(String code) {
		return Boolean.TRUE.equals(
				jdbc.queryForObject("select exists(select 1 from coupon where code = ?)", Boolean.class, code));
	}

	public Optional<Coupon> findByCode(String code) {
		return jdbc.query("select " + COLUMNS + " from coupon c where c.code = ?", CouponRepository::coupon, code)
				.stream().findFirst();
	}

	public Optional<Counted> findCounted(long id) {
		return jdbc.query(countedSql("where c.id = ?"), CouponRepository::counted, id).stream().findFirst();
	}

	/** 최근 만든 순 */
	public List<Counted> findAllCounted() {
		return jdbc.query(countedSql("") + " order by c.created_at desc, c.id desc", CouponRepository::counted);
	}

	/** 가입 자동 지급 대상. 기간·중지는 부르는 쪽에서 확인합니다. */
	public List<Coupon> findSignupAutoIssue() {
		return jdbc.query("select " + COLUMNS + " from coupon c where c.signup_auto_issue", CouponRepository::coupon);
	}

	public int setStopped(long id, boolean stopped) {
		return jdbc.update("update coupon set stopped = ? where id = ?", stopped, id);
	}

	private static String countedSql(String where) {
		return "select " + COLUMNS + """
				, (select count(*) from member_coupon mc where mc.coupon_id = c.id) as issued_count
				, (select count(*) from member_coupon mc where mc.coupon_id = c.id and mc.used_order_id is not null)
					as used_count
				from coupon c
				""" + where;
	}

	static Coupon coupon(ResultSet rs, int row) throws SQLException {
		return new Coupon(rs.getLong("id"), rs.getString("name"), CouponType.valueOf(rs.getString("type")),
				rs.getString("code"), (Integer) rs.getObject("discount_amount"), rs.getInt("min_order_amount"),
				rs.getObject("start_date", LocalDate.class), rs.getObject("end_date", LocalDate.class),
				(Integer) rs.getObject("valid_days"), rs.getBoolean("signup_auto_issue"), rs.getBoolean("stopped"),
				rs.getObject("created_at", OffsetDateTime.class));
	}

	private static Counted counted(ResultSet rs, int row) throws SQLException {
		return new Counted(coupon(rs, row), rs.getInt("issued_count"), rs.getInt("used_count"));
	}
}
