package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Public platform highlights shown in the Home page stats strip.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PublicStatsResponse {

    private long activeJobs;
    private long totalCompanies;
    private long totalCandidates;
}
