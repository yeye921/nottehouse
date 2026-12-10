package team.delete.notteroom.order.returns;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import team.delete.notteroom.order.Order;

interface ReturnRequestRepository extends JpaRepository<ReturnRequest, Long> {

	List<ReturnRequest> findByOrderIdOrderByIdAsc(Long orderId);

	List<ReturnRequest> findByOrderIdInAndStatusIn(Collection<Long> orderIds, Collection<ReturnStatus> statuses);

	/** 관리자 주문 목록의 반품·교환 탭. q 는 주문번호의 일부 */
	@Query(value = """
			select o from Order o
			where o.orderNumber like concat('%', :q, '%')
				and exists (select 1 from ReturnRequest r where r.orderId = o.id and r.status in :statuses)
			order by o.createdAt desc, o.id desc
			""", countQuery = """
			select count(o) from Order o
			where o.orderNumber like concat('%', :q, '%')
				and exists (select 1 from ReturnRequest r where r.orderId = o.id and r.status in :statuses)
			""")
	Page<Order> findOrdersWithStatusIn(@Param("statuses") Collection<ReturnStatus> statuses, @Param("q") String q,
			Pageable pageable);

	@Query("select count(distinct r.orderId) from ReturnRequest r where r.status in :statuses")
	long countOrdersWithStatusIn(@Param("statuses") Collection<ReturnStatus> statuses);

	/** 접수됨 → 회수 진행 중. 바뀌었으면 1, 이미 다른 상태였으면 0 */
	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("""
			update ReturnRequest r set r.status = :to, r.collectingAt = :now, r.updatedAt = :now
			where r.id = :id and r.status = :from
			""")
	int collect(@Param("id") Long id, @Param("from") ReturnStatus from, @Param("to") ReturnStatus to,
			@Param("now") OffsetDateTime now);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("""
			update ReturnRequest r set r.status = :to, r.refundAmount = :refundAmount, r.completedAt = :now,
				r.updatedAt = :now
			where r.id = :id and r.status = :from
			""")
	int complete(@Param("id") Long id, @Param("from") ReturnStatus from, @Param("to") ReturnStatus to,
			@Param("refundAmount") Integer refundAmount, @Param("now") OffsetDateTime now);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("""
			update ReturnRequest r set r.status = :to, r.rejectReason = :reason, r.rejectedAt = :now, r.updatedAt = :now
			where r.id = :id and r.status = :from
			""")
	int reject(@Param("id") Long id, @Param("from") ReturnStatus from, @Param("to") ReturnStatus to,
			@Param("reason") String reason, @Param("now") OffsetDateTime now);
}
