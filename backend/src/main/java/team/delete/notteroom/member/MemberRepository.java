package team.delete.notteroom.member;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MemberRepository extends JpaRepository<Member, Long> {

	Optional<Member> findByLoginId(String loginId);

	boolean existsByLoginId(String loginId);

	boolean existsByEmail(String email);

	Optional<Member> findByEmail(String email);

	Optional<Member> findByProviderAndProviderUserIdAndWithdrawnAtIsNull(Member.Provider provider,
			String providerUserId);

	boolean existsByIdAndWithdrawnAtIsNull(Long id);
}
