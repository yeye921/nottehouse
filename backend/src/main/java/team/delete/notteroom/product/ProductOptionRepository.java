package team.delete.notteroom.product;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductOptionRepository extends JpaRepository<ProductOption, Long> {

	List<ProductOption> findByProductIdOrderByDisplayOrderAscIdAsc(Long productId);
}
