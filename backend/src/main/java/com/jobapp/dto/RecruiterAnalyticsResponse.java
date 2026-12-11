package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;
import java.util.Map;

/**
 * Recruiter dashboard analytics payload containing 30-day application volume, hiring funnel, top jobs, and velocity KPIs.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RecruiterAnalyticsResponse {

    private List<Map<String, Object>> applicationsPerDay;
    private List<Map<String, Object>> funnel;
    private List<Map<String, Object>> topJobsByApplications;
    private double avgTimeToHireDays;
    private int avgCandidateMatchPercent;
    private long totalApplications;
    private long totalHired;
}
