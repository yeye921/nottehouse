package team.delete.notteroom.order.returns;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

interface ReturnPhotoRepository extends JpaRepository<ReturnPhoto, Long> {

	List<ReturnPhoto> findByReturnRequestIdInOrderByDisplayOrderAsc(Collection<Long> returnRequestIds);
}
