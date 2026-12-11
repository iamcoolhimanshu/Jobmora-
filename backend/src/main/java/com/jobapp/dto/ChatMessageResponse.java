package com.jobapp.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Chat message event delivered over REST pagination and STOMP /user/queue/messages (supports MESSAGE, TYPING, READ).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageResponse {

    private Long id;
    private Long conversationId;
    private Long senderId;
    private String senderName;
    private String senderEmail;
    private String content;
    private LocalDateTime sentAt;

    @JsonProperty("isRead")
    private boolean isRead;

    private String tempClientId;
    private String eventType; // "MESSAGE", "TYPING", or "READ"
}
