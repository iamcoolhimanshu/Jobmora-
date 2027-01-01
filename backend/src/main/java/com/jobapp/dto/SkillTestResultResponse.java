package com.jobapp.dto;

import com.jobapp.entity.SkillLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Detailed representation of a skill test attempt (supports both active attempts and submitted score reviews).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SkillTestResultResponse {

    private Long attemptId;
    private Long testId;
    private String skill;
    private SkillLevel level;
    private int durationMinutes;
    private int passPercent;
    private Integer scorePercent;
    private Boolean passed;
    private int totalQuestions;
    private int correctCount;
    private LocalDateTime startedAt;
    private LocalDateTime expiresAt;
    private LocalDateTime submittedAt;
    private boolean badgeAwarded;
    private String certificateCode;
    private List<String> weakTopics;
    private List<QuestionReviewResponse> reviews;
    private List<QuestionPromptResponse> questions;
}
