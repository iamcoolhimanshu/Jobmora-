package com.jobapp.dto;

import com.jobapp.entity.LiveInterviewStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Response payload describing a scheduled two-participant WebRTC Live Interview session and its unique roomCode.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LiveInterviewResponse {

    private Long id;
    private Long applicationId;
    private Long jobId;
    private String jobTitle;
    private String companyName;
    private Long recruiterId;
    private String recruiterName;
    private String recruiterEmail;
    private Long candidateId;
    private String candidateName;
    private String candidateEmail;
    private LocalDateTime scheduledAt;
    private String roomCode;
    private LiveInterviewStatus status;
    private LocalDateTime createdAt;
}
