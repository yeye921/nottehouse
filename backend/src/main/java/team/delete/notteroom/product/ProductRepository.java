package team.delete.notteroom.product;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {

	List<Product> findByStatusNotOrderByDisplayOrderAscIdAsc(ProductStatus status);

	Optional<Product> findByIdAndStatusNot(Long id, ProductStatus status);

	List<Product> findByIdInAndStatusNot(Collection<Long> ids, ProductStatus status);
}
