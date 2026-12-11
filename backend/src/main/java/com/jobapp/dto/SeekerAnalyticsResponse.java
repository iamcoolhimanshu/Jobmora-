package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;
import java.util.Map;

/**
 * Job Seeker personal career analytics payload covering application outcomes, assessment scores, mock trends, and badges.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SeekerAnalyticsResponse {

    private List<Map<String, Object>> applicationsByStatus;
    private List<Map<String, Object>> skillTestScoresOverTime;
    private List<Map<String, Object>> mockInterviewScoreTrend;
    private long badgeCount;
    private int profileStrengthPercent;
    private Integer latestAtsScore;
}
