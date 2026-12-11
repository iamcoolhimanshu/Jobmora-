package com.jobapp.controller;

import com.jobapp.dto.SeekerAnalyticsResponse;
import com.jobapp.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Jobmora REST endpoint exposing personal career analytics for authenticated Job Seekers.
 */
@RestController
@RequestMapping("/api/analytics")
public class SeekerAnalyticsController {

    private final AnalyticsService analyticsService;

    // Wires Jobmora's AnalyticsService into this controller.
    public SeekerAnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    // Returns application funnel, skill test score history, mock interview trends, and badge metrics for the seeker.
    @GetMapping("/me")
    public ResponseEntity<SeekerAnalyticsResponse> fetchMyAnalytics(
            @RequestParam(defaultValue = "30") int days,
            Authentication auth
    ) {
        return ResponseEntity.ok(analyticsService.getSeekerAnalytics(auth.getName(), days));
    }
}
