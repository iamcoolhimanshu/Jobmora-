package com.jobapp.dto;

import com.jobapp.entity.VideoInterviewStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Detailed response representing an asynchronous recorded video interview with prompts, clips, and recruiter review.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class VideoInterviewResponse {

    private Long id;
    private Long applicationId;
    private Long jobId;
    private String jobTitle;
    private String companyName;
    private Long recruiterId;
    private String recruiterName;
    private Long candidateId;
    private String candidateName;
    private String candidateEmail;
    private VideoInterviewStatus status;
    private List<String> questions;
    private LocalDateTime deadline;
    private Integer recruiterRating;
    private String recruiterNotes;
    private LocalDateTime createdAt;
    private List<VideoAnswerResponse> answers;
}
