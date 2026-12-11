package com.jobapp.repository;

import com.jobapp.entity.Application;
import com.jobapp.entity.ApplicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Database repository for job applications submitted by job seekers.
 */
public interface ApplicationRepository extends JpaRepository<Application, Long> {

    // Checks if a job seeker has already applied to a specific job to prevent duplicates.
    boolean existsByJobIdAndApplicantId(Long jobId, Long applicantId);

    // Lists all applications submitted by a job seeker, newest first.
    List<Application> findByApplicantIdOrderByAppliedAtDesc(Long applicantId);

    // Lists all applications submitted for a specific job, newest first.
    List<Application> findByJobIdOrderByAppliedAtDesc(Long jobId);

    // Counts total applications for a single job posting.
    long countByJobId(Long jobId);

    // Counts all applications received across all jobs posted by a recruiter.
    long countByJobPostedById(Long recruiterId);

    // Counts applications with a specific status across all jobs posted by a recruiter.
    long countByJobPostedByIdAndStatus(Long recruiterId, ApplicationStatus status);

    // Deletes all applications linked to a job before an admin permanently removes that job.
    void deleteByJobId(Long jobId);
}
