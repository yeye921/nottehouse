package team.delete.notteroom.wishlist;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** 찜 (M-14). 칸이 셋뿐이고 "이미 있으면 그대로"를 한 문장으로 처리하려고 SQL 로 다룹니다. */
@Repository
public class WishlistRepository {

	private final JdbcTemplate jdbc;

	public WishlistRepository(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	/** 최근 찜한 순서의 상품 번호 */
	public List<Long> productIdsOf(long memberId) {
		return jdbc.queryForList(
				"select product_id from wishlist where member_id = ? order by created_at desc, product_id desc",
				Long.class, memberId);
	}

	public boolean exists(long memberId, long productId) {
		return Boolean.TRUE.equals(jdbc.queryForObject(
				"select exists(select 1 from wishlist where member_id = ? and product_id = ?)", Boolean.class,
				memberId, productId));
	}

	public int count(long memberId) {
		Integer count = jdbc.queryForObject("select count(*) from wishlist where member_id = ?", Integer.class,
				memberId);
		return count == null ? 0 : count;
	}

	public void add(long memberId, long productId) {
		jdbc.update("insert into wishlist (member_id, product_id) values (?, ?) on conflict do nothing", memberId,
				productId);
	}

	public void remove(long memberId, long productId) {
		jdbc.update("delete from wishlist where member_id = ? and product_id = ?", memberId, productId);
	}

	public void removeAll(long memberId) {
		jdbc.update("delete from wishlist where member_id = ?", memberId);
	}

	/** 같은 회원의 찜하기를 한 줄로 세워 100개 제한이 동시에 눌러도 지켜지게 합니다. */
	public void lockMember(long memberId) {
		jdbc.queryForList("select id from member where id = ? for update", Long.class, memberId);
	}
}
