package team.delete.notteroom.category;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CategoryRepository extends JpaRepository<Category, Long> {

	List<Category> findAllByOrderByDisplayOrderAscIdAsc();

	boolean existsByName(String name);

	boolean existsByNameAndIdNot(String name, Long id);

	@Query("select coalesce(max(c.displayOrder), 0) from Category c")
	int maxDisplayOrder();
}
