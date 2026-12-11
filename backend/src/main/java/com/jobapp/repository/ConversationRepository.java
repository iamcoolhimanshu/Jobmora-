package com.jobapp.repository;

import com.jobapp.entity.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Database repository for seeker-recruiter Conversation threads.
 */
public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    // Lists all conversations where the user participates as either seeker or recruiter, most active first.
    List<Conversation> findBySeekerIdOrRecruiterIdOrderByLastMessageAtDesc(Long seekerId, Long recruiterId);

    // Finds an existing conversation thread for a specific (seeker, recruiter, job) tuple.
    Optional<Conversation> findBySeekerIdAndRecruiterIdAndJobId(Long seekerId, Long recruiterId, Long jobId);

    // Finds all conversations tied to a job (used before admin job deletion).
    List<Conversation> findByJobId(Long jobId);
}
