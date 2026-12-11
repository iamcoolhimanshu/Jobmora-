package com.jobapp.controller;

import com.jobapp.dto.JobMatchResponse;
import com.jobapp.dto.JobPageResponse;
import com.jobapp.dto.JobResponse;
import com.jobapp.dto.PublicStatsResponse;
import com.jobapp.entity.JobType;
import com.jobapp.service.JobService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Exposes job browsing, filtering, job detail, skill recommendations, and public homepage stats APIs.
 */
@RestController
@RequestMapping("/api/jobs")
public class JobController {

    private final JobService jobService;

    // Injects JobService to query, filter, and rank jobs.
    public JobController(JobService jobService) {
        this.jobService = jobService;
    }

    // Searches active jobs using optional filters and returns paginated results sorted newest first.
    @GetMapping
    public ResponseEntity<JobPageResponse> searchJobs(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) JobType jobType,
            @RequestParam(required = false) Integer minSalary,
            @RequestParam(required = false) Integer maxExperience,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication
    ) {
        String email = authentication != null ? authentication.getName() : null;
        JobPageResponse response = jobService.searchJobs(
                keyword, location, jobType, minSalary, maxExperience, page, size, email
        );
        return ResponseEntity.ok(response);
    }

    // Returns jobs matched against the logged-in job seeker's skills along with matchPercent.
    @GetMapping("/recommended")
    public ResponseEntity<List<JobResponse>> getRecommendedJobs(Authentication authentication) {
        List<JobResponse> recommended = jobService.getRecommendedJobs(authentication.getName());
        return ResponseEntity.ok(recommended);
    }

    // Returns public counts of active jobs, companies, and registered job seekers for the homepage.
    @GetMapping("/stats")
    public ResponseEntity<PublicStatsResponse> getPublicStats() {
        return ResponseEntity.ok(jobService.getPublicStats());
    }

    // Returns complete details for a single job posting by ID.
    @GetMapping("/{id}")
    public ResponseEntity<JobResponse> getJobById(
            @PathVariable Long id,
            Authentication authentication
    ) {
        String email = authentication != null ? authentication.getName() : null;
        JobResponse job = jobService.getJobById(id, email);
        return ResponseEntity.ok(job);
    }

    // Returns detailed skill match breakdown (matchPercent, matchedSkills, missingSkills, suggestion) for a Job Seeker.
    @GetMapping("/{id}/match")
    public ResponseEntity<JobMatchResponse> getJobMatch(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(jobService.getJobMatchBreakdown(id, authentication.getName()));
    }
}
