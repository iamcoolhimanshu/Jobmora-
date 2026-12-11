package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * STOMP signaling message exchanged inside /topic/live/{roomCode} for WebRTC SDP offers/answers, ICE candidates, and side chat.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class WebRtcSignalMessage {

    // Allowed values: JOIN, OFFER, ANSWER, ICE, CHAT, LEAVE
    private String type;
    private String senderEmail;
    private String senderName;
    private Object sdp;
    private Object candidate;
    private String text;
    private String timestamp;
}
