package com.jobapp.repository;

import com.jobapp.entity.SavedJob;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Database repository for jobs bookmarked by job seekers.
 */
public interface SavedJobRepository extends JpaRepository<SavedJob, Long> {

    // Checks if a user has already saved a particular job.
    boolean existsByUserIdAndJobId(Long userId, Long jobId);

    // Finds a specific saved-job bookmark so it can be removed when unsaving.
    Optional<SavedJob> findByUserIdAndJobId(Long userId, Long jobId);

    // Lists all jobs saved by a user, most recently saved first.
    List<SavedJob> findByUserIdOrderByIdDesc(Long userId);

    // Removes all bookmarks for a job before an admin permanently deletes that job.
    void deleteByJobId(Long jobId);
}
