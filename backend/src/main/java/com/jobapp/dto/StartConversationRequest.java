package com.jobapp.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request payload used strictly by a Recruiter to start (or open) a chat conversation with a Job Seeker.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StartConversationRequest {

    @NotNull(message = "Candidate seekerId is required")
    private Long seekerId;

    private Long jobId;

    private String initialMessage;
}
