package com.jobapp.controller;

import com.jobapp.dto.ChatMessagePageResponse;
import com.jobapp.dto.ChatMessageResponse;
import com.jobapp.dto.ChatSendRequest;
import com.jobapp.dto.ConversationResponse;
import com.jobapp.dto.MessageResponse;
import com.jobapp.dto.StartConversationRequest;
import com.jobapp.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;

/**
 * Jobmora REST and STOMP WebSocket (/app/chat.send -> /user/queue/messages) controller for seeker-recruiter messaging.
 */
@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    // Wires Jobmora's ChatService into this messaging controller.
    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    // Lists all active conversation threads for the authenticated seeker or recruiter.
    @GetMapping("/conversations")
    public ResponseEntity<List<ConversationResponse>> listConversations(Authentication auth) {
        return ResponseEntity.ok(chatService.listMyConversations(auth.getName()));
    }

    // Starts (or fetches) a direct conversation thread; restricted strictly to RECRUITER role.
    @PostMapping("/conversations")
    public ResponseEntity<ConversationResponse> openConversation(
            @Valid @RequestBody StartConversationRequest payload,
            Authentication auth
    ) {
        ConversationResponse created = chatService.startConversation(payload, auth.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // Returns paginated chronological messages inside a conversation thread.
    @GetMapping("/conversations/{id}/messages")
    public ResponseEntity<ChatMessagePageResponse> fetchConversationMessages(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            Authentication auth
    ) {
        return ResponseEntity.ok(chatService.getMessages(id, page, size, auth.getName()));
    }

    // Sends a message over REST (also pushes real-time STOMP delivery to /user/queue/messages).
    @PostMapping("/conversations/{id}/messages")
    public ResponseEntity<ChatMessageResponse> postConversationMessage(
            @PathVariable Long id,
            @RequestBody ChatSendRequest payload,
            Authentication auth
    ) {
        ChatMessageResponse sent = chatService.sendMessage(
                id,
                payload.getContent(),
                payload.getTempClientId(),
                auth.getName()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(sent);
    }

    // Marks all unread peer messages in a conversation as read and emits a STOMP read receipt.
    @PatchMapping("/conversations/{id}/read")
    public ResponseEntity<MessageResponse> markThreadAsRead(
            @PathVariable Long id,
            Authentication auth
    ) {
        chatService.markConversationRead(id, auth.getName());
        return ResponseEntity.ok(new MessageResponse("Messages marked as read"));
    }

    // STOMP WebSocket handler: receives /app/chat.send and delivers to both users' /user/queue/messages.
    @MessageMapping("/chat.send")
    public void handleStompSend(@Payload ChatSendRequest payload, Principal principal) {
        if (principal == null || payload == null || payload.getConversationId() == null) {
            return;
        }
        if (payload.isTyping() && (payload.getContent() == null || payload.getContent().isBlank())) {
            chatService.relayTypingIndicator(payload.getConversationId(), true, principal.getName());
            return;
        }
        chatService.sendMessage(
                payload.getConversationId(),
                payload.getContent(),
                payload.getTempClientId(),
                principal.getName()
        );
    }

    // STOMP WebSocket handler for lightweight typing start/stop indicators.
    @MessageMapping("/chat.typing")
    public void handleStompTyping(@Payload ChatSendRequest payload, Principal principal) {
        if (principal == null || payload == null || payload.getConversationId() == null) {
            return;
        }
        chatService.relayTypingIndicator(payload.getConversationId(), payload.isTyping(), principal.getName());
    }
}
