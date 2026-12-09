package team.delete.notteroom.product;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductInfoNoticeRepository extends JpaRepository<ProductInfoNotice, Long> {

	List<ProductInfoNotice> findByProductIdOrderByDisplayOrderAscIdAsc(Long productId);

	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("delete from ProductInfoNotice n where n.productId = :productId")
	void deleteByProductId(@Param("productId") Long productId);
}
