package team.delete.notteroom.category;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/** 상품과 카테고리의 연결 (P-11). 칸이 둘뿐이라 찜처럼 SQL 로 다룹니다. */
@Repository
public class ProductCategoryRepository {

	private final NamedParameterJdbcTemplate jdbc;

	public ProductCategoryRepository(NamedParameterJdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	/** 상품별 카테고리 번호. 카테고리 순서대로. 카테고리가 없는 상품은 들어 있지 않습니다. */
	public Map<Long, List<Long>> categoryIdsOf(Collection<Long> productIds) {
		Map<Long, List<Long>> result = new LinkedHashMap<>();
		if (productIds.isEmpty()) {
			return result;
		}
		jdbc.query("""
				select pc.product_id, pc.category_id
				from product_category pc
				         join category c on c.id = pc.category_id
				where pc.product_id in (:ids)
				order by c.display_order, c.id
				""", Map.of("ids", productIds), row -> {
			result.computeIfAbsent(row.getLong(1), id -> new ArrayList<>()).add(row.getLong(2));
		});
		return result;
	}

	public List<Long> productIdsOf(long categoryId) {
		return jdbc.queryForList("select product_id from product_category where category_id = :id",
				Map.of("id", categoryId), Long.class);
	}

	/** 카테고리별 상품 수. 삭제한 상품은 세지 않습니다. 상품이 없는 카테고리는 들어 있지 않습니다. */
	public Map<Long, Integer> productCounts() {
		Map<Long, Integer> result = new HashMap<>();
		jdbc.query("""
				select pc.category_id, count(*)
				from product_category pc
				         join product p on p.id = pc.product_id
				where not p.deleted
				group by pc.category_id
				""", row -> {
			result.put(row.getLong(1), row.getInt(2));
		});
		return result;
	}

	/** 상품의 카테고리를 통째로 바꿉니다. */
	public void replace(long productId, List<Long> categoryIds) {
		jdbc.update("delete from product_category where product_id = :id", Map.of("id", productId));
		for (Long categoryId : categoryIds) {
			jdbc.update("insert into product_category (product_id, category_id) values (:p, :c)",
					Map.of("p", productId, "c", categoryId));
		}
	}

	public void removeCategory(long categoryId) {
		jdbc.update("delete from product_category where category_id = :id", Map.of("id", categoryId));
	}
}
