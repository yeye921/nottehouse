package team.delete.notteroom.order;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<Order, Long> {

	Optional<Order> findByOrderNumber(String orderNumber);

	Optional<Order> findByIdempotencyKey(String idempotencyKey);

	List<Order> findByMemberIdAndStatusInOrderByCreatedAtDescIdDesc(Long memberId, Collection<OrderStatus> statuses);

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

	/** 관리자 상태 변경. 발송 시각도 함께 바꿉니다. 조건은 changeStatus 와 같습니다. (A-06) */
	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("""
			update Order o set o.status = :to, o.shippedAt = :shippedAt, o.updatedAt = current_timestamp
			where o.id = :id and o.status = :from
			""")
	int changeStatusWithShippedAt(@Param("id") Long id, @Param("from") OrderStatus from,
			@Param("to") OrderStatus to, @Param("shippedAt") OffsetDateTime shippedAt);

	/** 송장 입력. 주문이 statuses 중 하나일 때만 바꿉니다. (A-07) */
	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("""
			update Order o set o.courier = :courier, o.trackingNumber = :trackingNumber, o.updatedAt = current_timestamp
			where o.id = :id and o.status in :statuses
			""")
	int updateTracking(@Param("id") Long id, @Param("courier") String courier,
			@Param("trackingNumber") String trackingNumber, @Param("statuses") Collection<OrderStatus> statuses);

	/** 고객 취소 신청: from → 취소 요청. 돌아갈 상태로 from 을 적어 둡니다. (PAY-09) */
	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("""
			update Order o set o.status = :to, o.cancelReason = :reason, o.cancelReasonDetail = :detail,
				o.cancelRequestedAt = :now, o.cancelRequestedFrom = :from, o.updatedAt = current_timestamp
			where o.id = :id and o.status = :from
			""")
	int requestCancel(@Param("id") Long id, @Param("from") OrderStatus from, @Param("to") OrderStatus to,
			@Param("reason") CancelReason reason, @Param("detail") String detail, @Param("now") OffsetDateTime now);

	/** 관리자 취소 승인: 취소 요청 → 주문 취소 (PAY-10) */
	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("""
			update Order o set o.status = :to, o.canceledAt = :now, o.updatedAt = current_timestamp
			where o.id = :id and o.status = :from
			""")
	int approveCancel(@Param("id") Long id, @Param("from") OrderStatus from, @Param("to") OrderStatus to,
			@Param("now") OffsetDateTime now);

	/** 관리자 취소 거절: 취소 요청 → 신청 전 상태. 취소 사유도 지웁니다. (A-08) */
	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("""
			update Order o set o.status = :to, o.cancelReason = null, o.cancelReasonDetail = null, o.cancelRequestedAt = null,
				o.cancelRequestedFrom = null, o.updatedAt = current_timestamp
			where o.id = :id and o.status = :from and o.cancelRequestedFrom = :to
			""")
	int rejectCancel(@Param("id") Long id, @Param("from") OrderStatus from, @Param("to") OrderStatus to);

	/** 관리자 주문 목록. q 가 빈 문자열이면 모든 주문번호 */
	Page<Order> findByStatusInAndOrderNumberContainingOrderByCreatedAtDescIdDesc(Collection<OrderStatus> statuses,
			String q, Pageable pageable);

	@Query("select o.status as status, count(o) as count from Order o where o.status in :statuses group by o.status")
	List<StatusCount> countByStatus(@Param("statuses") Collection<OrderStatus> statuses);

	interface StatusCount {

		OrderStatus getStatus();

		long getCount();
	}
}
