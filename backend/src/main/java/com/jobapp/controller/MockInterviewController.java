package com.jobapp.controller;

import com.jobapp.dto.MockInterviewAnswerRequest;
import com.jobapp.dto.MockInterviewAnswerResponse;
import com.jobapp.dto.MockInterviewResponse;
import com.jobapp.dto.StartMockInterviewRequest;
import com.jobapp.service.MockInterviewService;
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
 * Jobmora REST endpoints for Job Seekers to practice private AI Mock Interviews with instant per-answer feedback.
 */
@RestController
@RequestMapping("/api/mock-interviews")
public class MockInterviewController {

    private final MockInterviewService mockInterviewService;

    // Wires Jobmora's MockInterviewService into this controller.
    public MockInterviewController(MockInterviewService mockInterviewService) {
        this.mockInterviewService = mockInterviewService;
    }

    // Creates a new AI mock interview session and generates tailored role + skill questions.
    @PostMapping
    public ResponseEntity<MockInterviewResponse> createMockSession(
            @Valid @RequestBody StartMockInterviewRequest payload,
            Authentication auth
    ) {
        MockInterviewResponse session = mockInterviewService.startSession(payload, auth.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(session);
    }

    // Submits an answer for one question index and returns an AI 0-10 score, feedback, and ideal-answer hint.
    @PostMapping("/{id}/answer")
    public ResponseEntity<MockInterviewAnswerResponse> submitQuestionAnswer(
            @PathVariable Long id,
            @Valid @RequestBody MockInterviewAnswerRequest payload,
            Authentication auth
    ) {
        return ResponseEntity.ok(mockInterviewService.submitAnswer(id, payload, auth.getName()));
    }

    // Completes the mock interview session and generates overall score, strengths, weaknesses, and tips.
    @PostMapping("/{id}/finish")
    public ResponseEntity<MockInterviewResponse> completeMockSession(
            @PathVariable Long id,
            Authentication auth
    ) {
        return ResponseEntity.ok(mockInterviewService.finishSession(id, auth.getName()));
    }

    // Lists all historical AI mock interview practice sessions for the logged-in seeker.
    @GetMapping
    public ResponseEntity<List<MockInterviewResponse>> listMyMockSessions(Authentication auth) {
        return ResponseEntity.ok(mockInterviewService.listMySessions(auth.getName()));
    }

    // Retrieves full details for a single AI mock interview session by ID.
    @GetMapping("/{id}")
    public ResponseEntity<MockInterviewResponse> fetchMockSession(
            @PathVariable Long id,
            Authentication auth
    ) {
        return ResponseEntity.ok(mockInterviewService.getSession(id, auth.getName()));
    }
}
