package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Inbox summary representing a seeker-recruiter Conversation with unread badge count and last message snippet.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ConversationResponse {

    private Long id;
    private Long seekerId;
    private String seekerName;
    private String seekerEmail;
    private String seekerHeadline;
    private Long recruiterId;
    private String recruiterName;
    private String recruiterEmail;
    private Long jobId;
    private String jobTitle;
    private String companyName;
    private String lastMessagePreview;
    private long unreadCount;
    private LocalDateTime lastMessageAt;
}
