package com.jobapp.repository;

import com.jobapp.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

/**
 * Database repository for Job postings with dynamic search support via JpaSpecificationExecutor.
 */
public interface JobRepository extends JpaRepository<Job, Long>, JpaSpecificationExecutor<Job> {

    // Returns all jobs posted by a specific recruiter, newest first.
    List<Job> findByPostedByIdOrderByCreatedAtDesc(Long recruiterId);

    // Returns all active jobs ordered by newest first (used for recommendations).
    List<Job> findByActiveTrueOrderByCreatedAtDesc();

    // Returns all jobs (active and closed) ordered by newest first for the admin panel.
    List<Job> findAllByOrderByCreatedAtDesc();

    // Counts how many jobs are currently open/active across the platform.
    long countByActiveTrue();

    // Counts total jobs posted by a specific recruiter.
    long countByPostedById(Long recruiterId);

    // Counts active jobs posted by a specific recruiter.
    long countByPostedByIdAndActiveTrue(Long recruiterId);
}
