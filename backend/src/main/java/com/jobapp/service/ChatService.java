package com.jobapp.service;

import com.jobapp.dto.ChatMessagePageResponse;
import com.jobapp.dto.ChatMessageResponse;
import com.jobapp.dto.ConversationResponse;
import com.jobapp.dto.StartConversationRequest;
import com.jobapp.entity.Conversation;
import com.jobapp.entity.Job;
import com.jobapp.entity.Message;
import com.jobapp.entity.Role;
import com.jobapp.entity.User;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.ConversationRepository;
import com.jobapp.repository.JobRepository;
import com.jobapp.repository.MessageRepository;
import com.jobapp.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Handles direct seeker-recruiter conversations, paginated history, read receipts, and STOMP /user/queue/messages delivery.
 */
@Service
public class ChatService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final JobRepository jobRepository;
    private final UserService userService;
    private final NotificationService notificationService;
    private final SimpMessagingTemplate messagingTemplate;

    // Injects chat repositories, user/job lookups, notification service, and STOMP SimpMessagingTemplate.
    public ChatService(
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            UserRepository userRepository,
            JobRepository jobRepository,
            UserService userService,
            NotificationService notificationService,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.jobRepository = jobRepository;
        this.userService = userService;
        this.notificationService = notificationService;
        this.messagingTemplate = messagingTemplate;
    }

    // Starts or retrieves a conversation thread; strictly restricted to RECRUITER accounts (seekers reply after).
    @Transactional
    public ConversationResponse startConversation(StartConversationRequest request, String callerEmail) {
        User caller = userService.getUserEntityByEmail(callerEmail);
        if (caller.getRole() != Role.RECRUITER) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only recruiters can start a new chat conversation");
        }

        User seeker = userRepository.findById(request.getSeekerId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Candidate not found"));
        if (seeker.getRole() != Role.JOB_SEEKER) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Target chat recipient must be a Job Seeker");
        }

        Job job = null;
        if (request.getJobId() != null) {
            job = jobRepository.findById(request.getJobId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Job not found"));
        }

        Long jobId = job != null ? job.getId() : null;
        Job finalJob = job;

        Conversation conversation = conversationRepository
                .findBySeekerIdAndRecruiterIdAndJobId(seeker.getId(), caller.getId(), jobId)
                .orElseGet(() -> {
                    Conversation created = new Conversation();
                    created.setSeeker(seeker);
                    created.setRecruiter(caller);
                    created.setJob(finalJob);
                    created.setLastMessageAt(LocalDateTime.now());
                    Conversation saved = conversationRepository.save(created);

                    notificationService.createNotification(
                            seeker,
                            caller.getFullName() + " started a direct chat conversation with you"
                                    + (finalJob != null ? " regarding " + finalJob.getTitle() : "") + "."
                    );
                    return saved;
                });

        if (request.getInitialMessage() != null && !request.getInitialMessage().trim().isEmpty()) {
            sendMessage(conversation.getId(), request.getInitialMessage().trim(), null, callerEmail);
        }

        return toConversationResponse(conversation, caller.getId());
    }

    // Lists all conversations for the logged-in seeker or recruiter sorted by most recent message activity.
    @Transactional(readOnly = true)
    public List<ConversationResponse> listMyConversations(String userEmail) {
        User user = userService.getUserEntityByEmail(userEmail);
        return conversationRepository
                .findBySeekerIdOrRecruiterIdOrderByLastMessageAtDesc(user.getId(), user.getId())
                .stream()
                .map(c -> toConversationResponse(c, user.getId()))
                .toList();
    }

    // Fetches paginated messages for a conversation in chronological order after verifying participant ownership.
    @Transactional(readOnly = true)
    public ChatMessagePageResponse getMessages(Long conversationId, int page, int size, String userEmail) {
        User user = userService.getUserEntityByEmail(userEmail);
        Conversation conversation = getAuthorizedConversation(conversationId, user.getId());

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        // Query newest slice first so page 0 always contains the latest messages, then reverse to chronological display order.
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "sentAt"));
        Page<Message> msgPage = messageRepository.findByConversationId(conversation.getId(), pageable);

        List<ChatMessageResponse> chronological = new ArrayList<>(
                msgPage.getContent().stream()
                        .map(m -> toMessageResponse(m, null, "MESSAGE"))
                        .toList()
        );
        Collections.reverse(chronological);

        return new ChatMessagePageResponse(
                chronological,
                msgPage.getNumber(),
                msgPage.getSize(),
                msgPage.getTotalElements(),
                msgPage.getTotalPages(),
                msgPage.isLast()
        );
    }

    // Saves a chat message and broadcasts it in real time to both participants on /user/queue/messages.
    @Transactional
    public ChatMessageResponse sendMessage(
            Long conversationId,
            String rawContent,
            String tempClientId,
            String senderEmail
    ) {
        if (rawContent == null || rawContent.trim().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Message content cannot be blank");
        }

        User sender = userService.getUserEntityByEmail(senderEmail);
        Conversation conversation = getAuthorizedConversation(conversationId, sender.getId());

        Message msg = new Message();
        msg.setConversation(conversation);
        msg.setSender(sender);
        msg.setContent(rawContent.trim());
        msg.setSentAt(LocalDateTime.now());
        msg.setRead(false);
        Message saved = messageRepository.save(msg);

        conversation.setLastMessageAt(saved.getSentAt());
        conversationRepository.save(conversation);

        ChatMessageResponse payload = toMessageResponse(saved, tempClientId, "MESSAGE");

        // Push real-time event to both seeker and recruiter queues (/user/queue/messages).
        messagingTemplate.convertAndSendToUser(conversation.getSeeker().getEmail(), "/queue/messages", payload);
        messagingTemplate.convertAndSendToUser(conversation.getRecruiter().getEmail(), "/queue/messages", payload);

        return payload;
    }

    // Relays a transient typing indicator event to the other conversation participant over STOMP.
    @Transactional(readOnly = true)
    public void relayTypingIndicator(Long conversationId, boolean typing, String senderEmail) {
        if (conversationId == null) {
            return;
        }
        User sender = userService.getUserEntityByEmail(senderEmail);
        Conversation conversation = getAuthorizedConversation(conversationId, sender.getId());

        User peer = conversation.getSeeker().getId().equals(sender.getId())
                ? conversation.getRecruiter()
                : conversation.getSeeker();

        ChatMessageResponse event = new ChatMessageResponse(
                null,
                conversation.getId(),
                sender.getId(),
                sender.getFullName(),
                sender.getEmail(),
                typing ? "typing" : "stopped",
                LocalDateTime.now(),
                false,
                null,
                "TYPING"
        );
        messagingTemplate.convertAndSendToUser(peer.getEmail(), "/queue/messages", event);
    }

    // Marks unread messages from the peer as read and notifies the peer with a READ receipt over STOMP.
    @Transactional
    public void markConversationRead(Long conversationId, String readerEmail) {
        User reader = userService.getUserEntityByEmail(readerEmail);
        Conversation conversation = getAuthorizedConversation(conversationId, reader.getId());

        List<Message> unread = messageRepository
                .findByConversationIdAndSenderIdNotAndIsReadFalse(conversation.getId(), reader.getId());
        if (unread.isEmpty()) {
            return;
        }

        for (Message m : unread) {
            m.setRead(true);
        }
        messageRepository.saveAll(unread);

        User peer = conversation.getSeeker().getId().equals(reader.getId())
                ? conversation.getRecruiter()
                : conversation.getSeeker();

        ChatMessageResponse receipt = new ChatMessageResponse(
                null,
                conversation.getId(),
                reader.getId(),
                reader.getFullName(),
                reader.getEmail(),
                "read",
                LocalDateTime.now(),
                true,
                null,
                "READ"
        );
        messagingTemplate.convertAndSendToUser(peer.getEmail(), "/queue/messages", receipt);
    }

    // Verifies the conversation exists and that the user is strictly the seeker or recruiter on that thread.
    private Conversation getAuthorizedConversation(Long conversationId, Long userId) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Conversation not found"));

        boolean isParticipant = conversation.getSeeker().getId().equals(userId)
                || conversation.getRecruiter().getId().equals(userId);
        if (!isParticipant) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You are not a participant in this conversation");
        }
        return conversation;
    }

    // Maps a Conversation entity into a ConversationResponse summary with unread count and last message snippet.
    private ConversationResponse toConversationResponse(Conversation c, Long viewerUserId) {
        String preview = messageRepository.findFirstByConversationIdOrderBySentAtDesc(c.getId())
                .map(Message::getContent)
                .orElse("Conversation opened");
        long unread = messageRepository.countByConversationIdAndSenderIdNotAndIsReadFalse(c.getId(), viewerUserId);

        Job job = c.getJob();
        return new ConversationResponse(
                c.getId(),
                c.getSeeker().getId(),
                c.getSeeker().getFullName(),
                c.getSeeker().getEmail(),
                c.getSeeker().getHeadline(),
                c.getRecruiter().getId(),
                c.getRecruiter().getFullName(),
                c.getRecruiter().getEmail(),
                job != null ? job.getId() : null,
                job != null ? job.getTitle() : null,
                job != null ? job.getCompany().getName() : null,
                preview,
                unread,
                c.getLastMessageAt()
        );
    }

    // Maps a Message entity into a ChatMessageResponse DTO.
    private ChatMessageResponse toMessageResponse(Message m, String tempClientId, String eventType) {
        return new ChatMessageResponse(
                m.getId(),
                m.getConversation().getId(),
                m.getSender().getId(),
                m.getSender().getFullName(),
                m.getSender().getEmail(),
                m.getContent(),
                m.getSentAt(),
                m.isRead(),
                tempClientId,
                eventType
        );
    }
}
