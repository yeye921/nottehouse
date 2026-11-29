package team.delete.notteroom.payment;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

	Optional<Payment> findByOrderId(Long orderId);

	/** 승인을 요청한 지 오래됐는데 아직 결과를 확정하지 못한 결제 */
	List<Payment> findByStatusAndRequestedAtBefore(PaymentStatus status, OffsetDateTime before);
}
