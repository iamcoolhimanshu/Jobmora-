package com.jobapp.repository;

import com.jobapp.entity.LiveInterview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Database repository for scheduled WebRTC LiveInterview rooms.
 */
public interface LiveInterviewRepository extends JpaRepository<LiveInterview, Long> {

    // Finds a live interview room by its unique room code.
    Optional<LiveInterview> findByRoomCode(String roomCode);

    // Lists all live interviews where the user is either the candidate or the recruiter.
    List<LiveInterview> findByCandidateIdOrRecruiterIdOrderByScheduledAtDesc(Long candidateId, Long recruiterId);

    // Deletes all live interviews tied to a job before an admin permanently removes that job.
    void deleteByApplicationJobId(Long jobId);
}
