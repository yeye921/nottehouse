package com.nottehouse.coupon;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 회원이 받은 쿠폰. 쓴 주문(used_order_id)이 있으면 사용, 없으면 미사용입니다.
 * 사용 처리·되돌리기는 "지금 미사용일 때만", "이 주문이 쓴 것만" 조건을 걸어 한 문장으로 합니다. (PAY-06)
 */
@Repository
public class MemberCouponRepository {

	/** 받은 쿠폰과 그 쿠폰의 내용 */
	public record Held(long id, long memberId, CouponRepository.Coupon coupon, LocalDate expiresOn,
			OffsetDateTime issuedAt, Long usedOrderId, OffsetDateTime usedAt) {
	}

	private static final String SELECT = """
			select mc.id as mc_id, mc.member_id, mc.expires_on, mc.issued_at, mc.used_order_id, mc.used_at,
				c.id, c.name, c.type, c.code, c.discount_amount, c.min_order_amount, c.start_date, c.end_date,
				c.valid_days, c.signup_auto_issue, c.stopped, c.created_at
			from member_coupon mc join coupon c on c.id = mc.coupon_id
			""";

	private final JdbcTemplate jdbc;

	public MemberCouponRepository(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	/** 쿠폰을 넣습니다. 이미 받은 쿠폰이면 넣지 않고 비어 있는 값을 돌려줍니다. */
	public Optional<Long> issue(long memberId, long couponId, LocalDate expiresOn, OffsetDateTime now) {
		return jdbc.queryForList("""
				insert into member_coupon (member_id, coupon_id, expires_on, issued_at) values (?, ?, ?, ?)
				on conflict (member_id, coupon_id) do nothing returning id
				""", Long.class, memberId, couponId, expiresOn, now).stream().findFirst();
	}

	public Optional<Held> find(long id) {
		return jdbc.query(SELECT + " where mc.id = ?", MemberCouponRepository::held, id).stream().findFirst();
	}

	/** 최근 받은 순 */
	public List<Held> findByMember(long memberId) {
		return jdbc.query(SELECT + " where mc.member_id = ? order by mc.issued_at desc, mc.id desc",
				MemberCouponRepository::held, memberId);
	}

	/** 미사용일 때만 이 주문이 쓴 것으로 바꿉니다. 바뀌었으면 1, 이미 쓰였으면 0입니다. */
	public int markUsed(long id, long orderId, OffsetDateTime now) {
		return jdbc.update(
				"update member_coupon set used_order_id = ?, used_at = ? where id = ? and used_order_id is null",
				orderId, now, id);
	}

	/** 결제가 실패한 주문이 쓴 쿠폰을 미사용으로 되돌립니다. (PAY-06) */
	public void releaseByOrder(long orderId) {
		jdbc.update("update member_coupon set used_order_id = null, used_at = null where used_order_id = ?", orderId);
	}

	/**
	 * 취소된 주문이 쓴 쿠폰을 미사용으로 되돌립니다. 사용 기간이 지났거나 회원이 탈퇴했으면 그대로 둡니다. (CP-09)
	 */
	public void restoreByOrder(long orderId, LocalDate today) {
		jdbc.update("""
				update member_coupon mc set used_order_id = null, used_at = null
				where mc.used_order_id = ? and mc.expires_on >= ?
					and exists (select 1 from member m where m.id = mc.member_id and m.withdrawn_at is null)
				""", orderId, today);
	}

	/** 탈퇴할 때 쓰지 않은 쿠폰을 지웁니다. 쓴 쿠폰은 주문 기록과 함께 남깁니다. (M-13) */
	public void deleteUnused(long memberId) {
		jdbc.update("delete from member_coupon where member_id = ? and used_order_id is null", memberId);
	}

	private static Held held(ResultSet rs, int row) throws SQLException {
		return new Held(rs.getLong("mc_id"), rs.getLong("member_id"), CouponRepository.coupon(rs, row),
				rs.getObject("expires_on", LocalDate.class), rs.getObject("issued_at", OffsetDateTime.class),
				(Long) rs.getObject("used_order_id"), rs.getObject("used_at", OffsetDateTime.class));
	}
}
