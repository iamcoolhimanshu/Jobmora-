package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Candidate assessment & badge snapshot displayed inside the Recruiter Kanban board side drawer.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CandidateScreeningSummaryResponse {

    private Long userId;
    private String fullName;
    private List<SkillBadgeResponse> verifiedBadges;
    private int completedSkillTests;
    private Integer bestSkillTestScore;
    private int completedMockInterviews;
    private Integer bestMockInterviewScore;
}
