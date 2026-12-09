package team.delete.notteroom.order.returns;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

interface ReturnRequestItemRepository extends JpaRepository<ReturnRequestItem, Long> {

	List<ReturnRequestItem> findByReturnRequestIdInOrderByIdAsc(Collection<Long> returnRequestIds);
}
