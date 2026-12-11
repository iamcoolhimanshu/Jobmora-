package com.jobapp.controller;

import com.jobapp.dto.ApplicationResponse;
import com.jobapp.dto.CandidateScreeningSummaryResponse;
import com.jobapp.dto.CreateVideoInterviewRequest;
import com.jobapp.dto.JobRequest;
import com.jobapp.dto.JobResponse;
import com.jobapp.dto.LiveInterviewResponse;
import com.jobapp.dto.RecruiterAnalyticsResponse;
import com.jobapp.dto.RecruiterStatsResponse;
import com.jobapp.dto.ReviewVideoInterviewRequest;
import com.jobapp.dto.ScheduleLiveInterviewRequest;
import com.jobapp.dto.UpdateApplicationStatusRequest;
import com.jobapp.dto.VideoInterviewResponse;
import com.jobapp.service.AnalyticsService;
import com.jobapp.service.LiveInterviewService;
import com.jobapp.service.RecruiterService;
import com.jobapp.service.VideoInterviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Jobmora HTTP endpoints used by hiring recruiters to manage postings, applicants, and hiring metrics.
 */
@RestController
@RequestMapping("/api/recruiter")
public class RecruiterController {

    private final RecruiterService recruiterService;
    private final VideoInterviewService videoInterviewService;
    private final LiveInterviewService liveInterviewService;
    private final AnalyticsService analyticsService;

    // Wires RecruiterService, VideoInterviewService, LiveInterviewService, and AnalyticsService into this HTTP controller.
    public RecruiterController(
            RecruiterService recruiterService,
            VideoInterviewService videoInterviewService,
            LiveInterviewService liveInterviewService,
            AnalyticsService analyticsService
    ) {
        this.recruiterService = recruiterService;
        this.videoInterviewService = videoInterviewService;
        this.liveInterviewService = liveInterviewService;
        this.analyticsService = analyticsService;
    }

    // Publishes a new Jobmora opening owned by the authenticated recruiter.
    @PostMapping("/jobs")
    public ResponseEntity<JobResponse> postNewOpening(
            @Valid @RequestBody JobRequest payload,
            Authentication auth
    ) {
        JobResponse created = recruiterService.createJob(payload, auth.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // Edits details or active flag on an existing Jobmora posting owned by the recruiter.
    @PutMapping("/jobs/{id}")
    public ResponseEntity<JobResponse> editOpening(
            @PathVariable Long id,
            @Valid @RequestBody JobRequest payload,
            Authentication auth
    ) {
        return ResponseEntity.ok(recruiterService.updateJob(id, payload, auth.getName()));
    }

    // Marks a Jobmora opening as closed (active = false) so new candidates cannot apply.
    @DeleteMapping("/jobs/{id}")
    public ResponseEntity<JobResponse> closeOpening(
            @PathVariable Long id,
            Authentication auth
    ) {
        return ResponseEntity.ok(recruiterService.closeJob(id, auth.getName()));
    }

    // Fetches all Jobmora postings created by the logged-in recruiter with applicant counts.
    @GetMapping("/jobs")
    public ResponseEntity<List<JobResponse>> listRecruiterOpenings(Authentication auth) {
        return ResponseEntity.ok(recruiterService.getMyJobs(auth.getName()));
    }

    // Lists all candidate submissions for one specific Jobmora posting owned by the recruiter.
    @GetMapping("/jobs/{id}/applications")
    public ResponseEntity<List<ApplicationResponse>> listApplicantsForOpening(
            @PathVariable Long id,
            Authentication auth
    ) {
        return ResponseEntity.ok(recruiterService.getJobApplications(id, auth.getName()));
    }

    // Transitions a candidate submission status (SHORTLISTED, REJECTED, HIRED) and triggers notification.
    @PatchMapping("/applications/{id}/status")
    public ResponseEntity<ApplicationResponse> changeCandidateStage(
            @PathVariable Long id,
            @Valid @RequestBody UpdateApplicationStatusRequest payload,
            Authentication auth
    ) {
        ApplicationResponse result = recruiterService.updateApplicationStatus(id, payload.getStatus(), auth.getName());
        return ResponseEntity.ok(result);
    }

    // Retrieves recruiter KPI summary cards for the Jobmora recruiter console.
    @GetMapping("/stats")
    public ResponseEntity<RecruiterStatsResponse> fetchRecruiterMetrics(Authentication auth) {
        return ResponseEntity.ok(recruiterService.getMyStats(auth.getName()));
    }

    // Sends an asynchronous recorded Video Interview invitation to a candidate for an owned job application.
    @PostMapping("/applications/{id}/video-interview")
    public ResponseEntity<VideoInterviewResponse> inviteRecordedVideoInterview(
            @PathVariable Long id,
            @Valid @RequestBody CreateVideoInterviewRequest payload,
            Authentication auth
    ) {
        VideoInterviewResponse invited = videoInterviewService.inviteCandidate(id, payload, auth.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(invited);
    }

    // Submits a recruiter's 1-5 rating and evaluation notes on a candidate's recorded video interview.
    @PatchMapping("/video-interviews/{id}/review")
    public ResponseEntity<VideoInterviewResponse> reviewRecordedVideoInterview(
            @PathVariable Long id,
            @Valid @RequestBody ReviewVideoInterviewRequest payload,
            Authentication auth
    ) {
        return ResponseEntity.ok(videoInterviewService.reviewInterview(id, payload, auth.getName()));
    }

    // Schedules a real-time WebRTC Live Interview time slot and generates a unique room code.
    @PostMapping("/applications/{id}/live-interview")
    public ResponseEntity<LiveInterviewResponse> scheduleLiveWebRtcInterview(
            @PathVariable Long id,
            @Valid @RequestBody ScheduleLiveInterviewRequest payload,
            Authentication auth
    ) {
        LiveInterviewResponse scheduled = liveInterviewService.scheduleLiveInterview(id, payload, auth.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(scheduled);
    }

    // Returns time-series applications, hiring funnel, top jobs, avg time-to-hire, and avg match % for the recruiter.
    @GetMapping("/analytics")
    public ResponseEntity<RecruiterAnalyticsResponse> fetchRecruiterAnalytics(
            @RequestParam(defaultValue = "30") int days,
            Authentication auth
    ) {
        return ResponseEntity.ok(analyticsService.getRecruiterAnalytics(auth.getName(), days));
    }

    // Returns verified skill badges and assessment score summary for a candidate shown inside the Kanban drawer.
    @GetMapping("/candidates/{id}/screening")
    public ResponseEntity<CandidateScreeningSummaryResponse> fetchCandidateScreeningSummary(@PathVariable Long id) {
        return ResponseEntity.ok(analyticsService.getCandidateScreeningSummary(id));
    }
}
