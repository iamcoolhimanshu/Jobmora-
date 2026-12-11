package com.jobapp.repository;

import com.jobapp.entity.VideoAnswer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Database repository for individual candidate VideoAnswer clips uploaded for a VideoInterview.
 */
public interface VideoAnswerRepository extends JpaRepository<VideoAnswer, Long> {

    // Lists all uploaded video clips for a video interview ordered by questionIndex.
    List<VideoAnswer> findByVideoInterviewIdOrderByQuestionIndexAsc(Long videoInterviewId);

    // Finds an existing answer clip for a question index so retakes replace cleanly.
    Optional<VideoAnswer> findByVideoInterviewIdAndQuestionIndex(Long videoInterviewId, Integer questionIndex);

    // Deletes all answer clips belonging to a video interview.
    void deleteByVideoInterviewId(Long videoInterviewId);
}
