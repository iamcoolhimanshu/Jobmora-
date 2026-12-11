package com.jobapp.repository;

import com.jobapp.entity.SkillBadge;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Database repository for verified SkillBadge credentials earned by candidates.
 */
public interface SkillBadgeRepository extends JpaRepository<SkillBadge, Long> {

    // Finds an existing skill badge for a user and skill name (case-insensitive).
    Optional<SkillBadge> findByUserIdAndSkillIgnoreCase(Long userId, String skill);

    // Lists all non-expired badges earned by a specific user, newest first.
    List<SkillBadge> findByUserIdAndExpiresAtAfterOrderByEarnedAtDesc(Long userId, LocalDateTime now);

    // Counts active (non-expired) verified badges for a candidate.
    long countByUserIdAndExpiresAtAfter(Long userId, LocalDateTime now);
}
