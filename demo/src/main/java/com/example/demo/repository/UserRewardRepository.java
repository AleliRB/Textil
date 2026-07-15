package com.example.demo.repository;
 
import com.example.demo.entity.UserReward;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
 
@Repository
public interface UserRewardRepository extends JpaRepository<UserReward, Long> {
    List<UserReward> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<UserReward> findByUserIdAndUsedFalse(Long userId);
    Optional<UserReward> findByCode(String code);
    Optional<UserReward> findByCodeAndUserId(String code, Long userId);
}
