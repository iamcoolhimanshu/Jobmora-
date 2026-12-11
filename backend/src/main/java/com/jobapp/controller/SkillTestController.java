package com.jobapp.controller;

import com.jobapp.dto.SkillTestCardResponse;
import com.jobapp.dto.SkillTestResultResponse;
import com.jobapp.dto.StartSkillTestRequest;
import com.jobapp.dto.StartSkillTestResponse;
import com.jobapp.dto.SubmitSkillTestRequest;
import com.jobapp.service.SkillTestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Jobmora REST endpoints for Job Seekers to discover, start, submit, and review timed technical skill assessments.
 */
@RestController
@RequestMapping("/api/skill-tests")
public class SkillTestController {

    private final SkillTestService skillTestService;

    // Wires Jobmora's SkillTestService into this assessment controller.
    public SkillTestController(SkillTestService skillTestService) {
        this.skillTestService = skillTestService;
    }

    // Lists available Beginner, Intermediate, and Advanced skill tests matching the logged-in seeker's profile skills.
    @GetMapping("/my-skills")
    public ResponseEntity<List<SkillTestCardResponse>> listMySkillTests(Authentication auth) {
        return ResponseEntity.ok(skillTestService.getTestsForMySkills(auth.getName()));
    }

    // Starts (or resumes) a timed 10-question assessment without exposing correct answers.
    @PostMapping("/start")
    public ResponseEntity<StartSkillTestResponse> launchSkillAssessment(
            @Valid @RequestBody StartSkillTestRequest payload,
            Authentication auth
    ) {
        StartSkillTestResponse started = skillTestService.startSkillTest(payload, auth.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(started);
    }

    // Submits candidate MCQ answers for server-side grading, timer verification, and badge evaluation.
    @PostMapping("/attempts/{id}/submit")
    public ResponseEntity<SkillTestResultResponse> submitAssessmentAnswers(
            @PathVariable Long id,
            @RequestBody(required = false) SubmitSkillTestRequest payload,
            Authentication auth
    ) {
        return ResponseEntity.ok(skillTestService.submitAttempt(id, payload, auth.getName()));
    }

    // Lists all past and active skill assessment attempts for the logged-in seeker.
    @GetMapping("/attempts/me")
    public ResponseEntity<List<SkillTestResultResponse>> listMyAssessmentHistory(Authentication auth) {
        return ResponseEntity.ok(skillTestService.getMyAttempts(auth.getName()));
    }

    // Loads a single skill assessment attempt (prompts if active, or full graded review if submitted).
    @GetMapping("/attempts/{id}")
    public ResponseEntity<SkillTestResultResponse> fetchAssessmentAttempt(
            @PathVariable Long id,
            Authentication auth
    ) {
        return ResponseEntity.ok(skillTestService.getAttemptDetail(id, auth.getName()));
    }
}
