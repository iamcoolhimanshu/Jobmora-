package com.jobapp.controller;

import com.jobapp.dto.ResumeAnalysisResponse;
import com.jobapp.service.ResumeAnalyzerService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Jobmora REST endpoints for uploading PDF resumes to compute ATS scores, keyword gaps, section audits, and AI tips.
 */
@RestController
@RequestMapping("/api/resume")
public class ResumeAnalyzerController {

    private final ResumeAnalyzerService resumeAnalyzerService;

    // Wires Jobmora's ResumeAnalyzerService into this controller.
    public ResumeAnalyzerController(ResumeAnalyzerService resumeAnalyzerService) {
        this.resumeAnalyzerService = resumeAnalyzerService;
    }

    // Evaluates a multipart PDF resume (max 5 MB) against an optional target job ID or user profile skills.
    @PostMapping(value = "/analyze", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ResumeAnalysisResponse> evaluateResumePdf(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "jobId", required = false) Long jobId,
            Authentication auth
    ) {
        ResumeAnalysisResponse report = resumeAnalyzerService.analyzeResume(file, jobId, auth.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(report);
    }

    // Lists all historical ATS resume analysis reports for the logged-in Job Seeker.
    @GetMapping("/history")
    public ResponseEntity<List<ResumeAnalysisResponse>> listResumeAnalysisHistory(Authentication auth) {
        return ResponseEntity.ok(resumeAnalyzerService.getMyHistory(auth.getName()));
    }
}
