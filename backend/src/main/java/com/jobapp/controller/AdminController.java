package com.jobapp.controller;

import com.jobapp.dto.AdminAnalyticsResponse;
import com.jobapp.dto.AdminStatsResponse;
import com.jobapp.dto.JobResponse;
import com.jobapp.dto.MessageResponse;
import com.jobapp.dto.UserResponse;
import com.jobapp.service.AdminService;
import com.jobapp.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Jobmora administration endpoints restricted to ADMIN accounts for user, posting, and KPI oversight.
 */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final AnalyticsService analyticsService;

    // Wires Jobmora's AdminService and AnalyticsService into this administrative controller.
    public AdminController(AdminService adminService, AnalyticsService analyticsService) {
        this.adminService = adminService;
        this.analyticsService = analyticsService;
    }

    // Lists every registered Jobmora account across seekers, recruiters, and admins.
    @GetMapping("/users")
    public ResponseEntity<List<UserResponse>> listPlatformAccounts() {
        return ResponseEntity.ok(adminService.getAllUsers());
    }

    // Lists all Jobmora postings (active and closed) for administrative review.
    @GetMapping("/jobs")
    public ResponseEntity<List<JobResponse>> listPlatformPostings() {
        return ResponseEntity.ok(adminService.getAllJobs());
    }

    // Permanently removes a Jobmora posting and its child submissions/bookmarks.
    @DeleteMapping("/jobs/{id}")
    public ResponseEntity<MessageResponse> removePostingPermanently(@PathVariable Long id) {
        adminService.deleteJob(id);
        return ResponseEntity.ok(new MessageResponse("Job deleted permanently by administrator"));
    }

    // Returns platform-wide Jobmora metrics for the Admin overview console.
    @GetMapping("/stats")
    public ResponseEntity<AdminStatsResponse> fetchPlatformMetrics() {
        return ResponseEntity.ok(adminService.getPlatformStats());
    }

    // Returns role breakdown, daily job postings, top skills, and skill test pass rate for Admin charts.
    @GetMapping("/analytics")
    public ResponseEntity<AdminAnalyticsResponse> fetchAdminAnalytics(
            @RequestParam(defaultValue = "30") int days
    ) {
        return ResponseEntity.ok(analyticsService.getAdminAnalytics(days));
    }
}
