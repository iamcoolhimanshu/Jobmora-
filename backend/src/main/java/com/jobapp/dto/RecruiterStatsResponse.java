package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dashboard summary counts for a recruiter's job postings and incoming applications.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RecruiterStatsResponse {

    private long totalJobs;
    private long activeJobs;
    private long totalApplications;
    private long shortlisted;
    private long hired;
}
