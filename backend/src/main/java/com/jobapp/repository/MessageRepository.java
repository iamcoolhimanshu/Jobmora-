package com.jobapp.repository;

import com.jobapp.entity.Message;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Database repository for chat Message rows with pagination and unread receipt queries.
 */
public interface MessageRepository extends JpaRepository<Message, Long> {

    // Fetches paginated messages in a conversation ordered newest first (or custom Pageable sort).
    Page<Message> findByConversationId(Long conversationId, Pageable pageable);

    // Fetches the most recent message in a conversation for inbox preview snippets.
    Optional<Message> findFirstByConversationIdOrderBySentAtDesc(Long conversationId);

    // Counts unread messages sent by the other participant in a conversation.
    long countByConversationIdAndSenderIdNotAndIsReadFalse(Long conversationId, Long viewerUserId);

    // Loads unread messages sent by the other participant so they can be marked read in bulk.
    List<Message> findByConversationIdAndSenderIdNotAndIsReadFalse(Long conversationId, Long viewerUserId);

    // Deletes all messages belonging to a conversation before removing the conversation.
    void deleteByConversationId(Long conversationId);
}
