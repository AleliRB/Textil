package com.example.demo.repository;

import com.example.demo.entity.AIPreference;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface AIPreferenceRepository extends JpaRepository<AIPreference, Long> {
    Optional<AIPreference> findByUserId(Long userId);
}
