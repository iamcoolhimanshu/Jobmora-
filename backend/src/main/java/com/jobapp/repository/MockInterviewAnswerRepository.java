package com.jobapp.repository;

import com.jobapp.entity.MockInterviewAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Database repository for question/answer records inside an AI MockInterview session.
 */
public interface MockInterviewAnswerRepository extends JpaRepository<MockInterviewAnswer, Long> {

    // Lists all questions/answers in a mock interview ordered by questionIndex ascending.
    List<MockInterviewAnswer> findByMockInterviewIdOrderByQuestionIndexAsc(Long mockInterviewId);

    // Finds a specific question slot inside a mock interview by 0-based questionIndex.
    Optional<MockInterviewAnswer> findByMockInterviewIdAndQuestionIndex(Long mockInterviewId, Integer questionIndex);
}
