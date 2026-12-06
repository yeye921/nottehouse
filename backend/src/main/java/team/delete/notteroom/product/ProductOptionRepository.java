package team.delete.notteroom.product;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductOptionRepository extends JpaRepository<ProductOption, Long> {

	/** 지운(감춘) 옵션을 뺀 옵션, 화면 순서대로 */
	List<ProductOption> findByProductIdAndDeletedFalseOrderByDisplayOrderAscIdAsc(Long productId);

	List<ProductOption> findByProductIdInAndDeletedFalse(Collection<Long> productIds);
}
