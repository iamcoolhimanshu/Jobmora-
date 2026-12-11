package com.jobapp.controller;

import com.jobapp.dto.ApplicationResponse;
import com.jobapp.dto.ApplyJobRequest;
import com.jobapp.dto.JobResponse;
import com.jobapp.dto.MessageResponse;
import com.jobapp.service.ApplicationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Exposes job seeker endpoints for applying to jobs, tracking applications, and managing saved jobs.
 */
@RestController
@RequestMapping("/api")
public class ApplicationController {

    private final ApplicationService applicationService;

    // Injects ApplicationService to handle job applications and bookmarks.
    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    // Submits an application for a job on behalf of the logged-in job seeker.
    @PostMapping("/jobs/{id}/apply")
    public ResponseEntity<ApplicationResponse> applyToJob(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ApplyJobRequest request,
            Authentication authentication
    ) {
        ApplyJobRequest safeRequest = request != null ? request : new ApplyJobRequest();
        ApplicationResponse response = applicationService.applyToJob(id, safeRequest, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Returns all applications submitted by the logged-in job seeker.
    @GetMapping("/applications/me")
    public ResponseEntity<List<ApplicationResponse>> getMyApplications(Authentication authentication) {
        return ResponseEntity.ok(applicationService.getMyApplications(authentication.getName()));
    }

    // Saves (bookmarks) a job for the logged-in job seeker.
    @PostMapping("/jobs/{id}/save")
    public ResponseEntity<MessageResponse> saveJob(
            @PathVariable Long id,
            Authentication authentication
    ) {
        applicationService.saveJob(id, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(new MessageResponse("Job saved successfully"));
    }

    // Removes a saved job bookmark for the logged-in job seeker.
    @DeleteMapping("/jobs/{id}/save")
    public ResponseEntity<MessageResponse> unsaveJob(
            @PathVariable Long id,
            Authentication authentication
    ) {
        applicationService.unsaveJob(id, authentication.getName());
        return ResponseEntity.ok(new MessageResponse("Job removed from saved list"));
    }

    // Lists all jobs currently bookmarked by the logged-in job seeker.
    @GetMapping("/saved-jobs")
    public ResponseEntity<List<JobResponse>> getMySavedJobs(Authentication authentication) {
        return ResponseEntity.ok(applicationService.getMySavedJobs(authentication.getName()));
    }
}
