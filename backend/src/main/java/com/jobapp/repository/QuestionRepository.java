package com.jobapp.repository;

import com.jobapp.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Database repository for multiple-choice Question rows belonging to SkillTests.
 */
public interface QuestionRepository extends JpaRepository<Question, Long> {

    // Lists all questions for a skill test ordered deterministically by primary key.
    List<Question> findBySkillTestIdOrderByIdAsc(Long skillTestId);

    // Counts stored questions for a skill test to check if AI generation is needed.
    long countBySkillTestId(Long skillTestId);
}
