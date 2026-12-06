package team.delete.notteroom.product;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {

	// 삭제한 상품(A-13)은 어떤 조회에도 나오지 않습니다.

	List<Product> findByStatusNotAndDeletedFalseOrderByDisplayOrderAscIdAsc(ProductStatus status);

	Optional<Product> findByIdAndStatusNotAndDeletedFalse(Long id, ProductStatus status);

	List<Product> findByIdInAndStatusNotAndDeletedFalse(Collection<Long> ids, ProductStatus status);

	/** 관리자 화면용. 숨김 상품까지 모두 노출 순서대로 */
	List<Product> findByDeletedFalseOrderByDisplayOrderAscIdAsc();

	Optional<Product> findByIdAndDeletedFalse(Long id);
}
