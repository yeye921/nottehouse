package team.delete.notteroom.product;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductImageRepository extends JpaRepository<ProductImage, Long> {

	List<ProductImage> findByProductIdOrderByDisplayOrderAscIdAsc(Long productId);

	List<ProductImage> findByProductIdInAndKindOrderByDisplayOrderAscIdAsc(Collection<Long> productIds,
			ImageKind kind);
}
