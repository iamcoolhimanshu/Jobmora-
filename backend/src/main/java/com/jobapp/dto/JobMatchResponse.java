package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Detailed skill-match breakdown comparing a job seeker's profile skills against a target job's required skills.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class JobMatchResponse {

    private Long jobId;
    private String jobTitle;
    private int matchPercent;
    private List<String> matchedSkills;
    private List<String> missingSkills;
    private String suggestion;
}
