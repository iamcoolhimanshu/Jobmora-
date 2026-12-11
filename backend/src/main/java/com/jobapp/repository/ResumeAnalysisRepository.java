package com.jobapp.repository;

import com.jobapp.entity.ResumeAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Database repository for stored ATS ResumeAnalysis reports per job seeker.
 */
public interface ResumeAnalysisRepository extends JpaRepository<ResumeAnalysis, Long> {

    // Lists all resume analysis reports for a job seeker, newest first.
    List<ResumeAnalysis> findByUserIdOrderByCreatedAtDesc(Long userId);
}
