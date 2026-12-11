package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;
import java.util.Map;

/**
 * Platform-wide Admin analytics payload covering user role distribution, daily job postings, top skills, and test pass rate.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminAnalyticsResponse {

    private List<Map<String, Object>> usersPerRole;
    private List<Map<String, Object>> jobsPerDay;
    private List<Map<String, Object>> topInDemandSkills;
    private int testPassRatePercent;
    private long totalTestAttempts;
    private long passedTestAttempts;
}
