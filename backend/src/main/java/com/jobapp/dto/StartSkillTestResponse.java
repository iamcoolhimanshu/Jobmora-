package com.jobapp.dto;

import com.jobapp.entity.SkillLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Response returned when starting or resuming an active skill test attempt.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StartSkillTestResponse {

    private Long attemptId;
    private Long testId;
    private String skill;
    private SkillLevel level;
    private int durationMinutes;
    private int passPercent;
    private LocalDateTime startedAt;
    private LocalDateTime expiresAt;
    private boolean resumed;
    private List<QuestionPromptResponse> questions;
}
