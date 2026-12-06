package team.delete.notteroom.product;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductImageRepository extends JpaRepository<ProductImage, Long> {

	List<ProductImage> findByProductIdOrderByDisplayOrderAscIdAsc(Long productId);

	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("delete from ProductImage i where i.productId = :productId")
	void deleteByProductId(@Param("productId") Long productId);

	List<ProductImage> findByProductIdInAndKindOrderByDisplayOrderAscIdAsc(Collection<Long> productIds,
			ImageKind kind);
}
