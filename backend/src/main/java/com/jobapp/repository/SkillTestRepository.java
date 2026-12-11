package com.jobapp.repository;

import com.jobapp.entity.SkillLevel;
import com.jobapp.entity.SkillTest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Database repository for SkillTest definitions across technical skills and difficulty levels.
 */
public interface SkillTestRepository extends JpaRepository<SkillTest, Long> {

    // Finds a skill test matching a skill name (case-insensitive) and difficulty tier.
    Optional<SkillTest> findBySkillIgnoreCaseAndLevel(String skill, SkillLevel level);

    // Lists all stored test definitions matching a given skill name (case-insensitive).
    List<SkillTest> findBySkillIgnoreCase(String skill);
}
