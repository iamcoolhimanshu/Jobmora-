package com.jobapp.repository;

import com.jobapp.entity.VideoInterview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Database repository for asynchronous recorded VideoInterview invitations and recruiter reviews.
 */
public interface VideoInterviewRepository extends JpaRepository<VideoInterview, Long> {

    // Lists all recorded video interviews invited for a specific candidate, newest first.
    List<VideoInterview> findByCandidateIdOrderByCreatedAtDesc(Long candidateId);

    // Lists all recorded video interviews created by a specific recruiter, newest first.
    List<VideoInterview> findByRecruiterIdOrderByCreatedAtDesc(Long recruiterId);

    // Lists all video interviews linked to a specific job application.
    List<VideoInterview> findByApplicationIdOrderByCreatedAtDesc(Long applicationId);

    // Finds all video interviews belonging to a specific job (used before admin job deletion).
    List<VideoInterview> findByApplicationJobId(Long jobId);
}
