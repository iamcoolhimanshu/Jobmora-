package com.jobapp.dto;

import com.jobapp.entity.SkillLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Verified skill badge credential displayed on candidate profiles and recruiter applicant cards.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SkillBadgeResponse {

    private Long id;
    private Long userId;
    private String skill;
    private SkillLevel level;
    private String tierLabel;
    private Integer scorePercent;
    private LocalDateTime earnedAt;
    private LocalDateTime expiresAt;
}
