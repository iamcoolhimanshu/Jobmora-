package com.jobapp.repository;

import com.jobapp.entity.MockInterview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Database repository for private candidate AI MockInterview sessions.
 */
public interface MockInterviewRepository extends JpaRepository<MockInterview, Long> {

    // Lists all mock interview sessions for a user, newest first.
    List<MockInterview> findByUserIdOrderByCreatedAtDesc(Long userId);
}
