package team.delete.notteroom.order;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

	List<OrderItem> findByOrderId(Long orderId);

	List<OrderItem> findByOrderIdInOrderByIdAsc(Collection<Long> orderIds);

	boolean existsByOptionId(Long optionId);
}
