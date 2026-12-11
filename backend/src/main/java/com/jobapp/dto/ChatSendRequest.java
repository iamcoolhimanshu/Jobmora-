package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Payload sent over STOMP (/app/chat.send) or REST to transmit a chat message or typing indicator.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ChatSendRequest {

    private Long conversationId;
    private String content;
    private String tempClientId;
    private boolean typing;
}
