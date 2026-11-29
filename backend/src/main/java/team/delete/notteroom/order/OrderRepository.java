package team.delete.notteroom.order;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<Order, Long> {

	Optional<Order> findByOrderNumber(String orderNumber);

	Optional<Order> findByIdempotencyKey(String idempotencyKey);

	boolean existsByOrderNumber(String orderNumber);

	/**
	 * 주문이 from 상태일 때만 to 상태로 바꿉니다. 바뀌었으면 1, 이미 다른 상태였으면 0을 돌려줍니다.
	 * 같은 주문으로 요청이 동시에 와도 DB가 하나만 통과시킵니다. (PAY-03)
	 */
	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("""
			update Order o set o.status = :to, o.updatedAt = current_timestamp
			where o.id = :id and o.status = :from
			""")
	int changeStatus(@Param("id") Long id, @Param("from") OrderStatus from, @Param("to") OrderStatus to);
}
