package com.jobapp.dto;

import com.jobapp.entity.SkillLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Represents a skill assessment card shown on /skills for one of the logged-in seeker's skills and difficulty tiers.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SkillTestCardResponse {

    private String skill;
    private SkillLevel level;
    private int durationMinutes;
    private int passPercent;
    private int questionCount;
    private Integer bestScorePercent;
    private boolean passed;
    private Long activeAttemptId;
}
