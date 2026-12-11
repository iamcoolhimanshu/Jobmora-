package com.jobapp.repository;

import com.jobapp.entity.TestAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Database repository for candidate SkillTest attempts and score history.
 */
public interface TestAttemptRepository extends JpaRepository<TestAttempt, Long> {

    // Lists all test attempts by a user, newest started first.
    List<TestAttempt> findByUserIdOrderByStartedAtDesc(Long userId);

    // Finds any unsubmitted (in-progress) attempts by a user for a specific skill test.
    List<TestAttempt> findByUserIdAndSkillTestIdAndSubmittedAtIsNull(Long userId, Long skillTestId);

    // Lists all submitted attempts by a user for a specific skill test.
    List<TestAttempt> findByUserIdAndSkillTestIdAndSubmittedAtIsNotNull(Long userId, Long skillTestId);

    // Counts total submitted attempts across the platform (used in Admin analytics).
    long countBySubmittedAtIsNotNull();

    // Counts passed submitted attempts across the platform (used in Admin analytics).
    long countBySubmittedAtIsNotNullAndPassedTrue();
}
