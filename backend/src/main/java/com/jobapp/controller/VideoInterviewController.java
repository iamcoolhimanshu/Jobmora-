package com.jobapp.controller;

import com.jobapp.dto.VideoInterviewResponse;
import com.jobapp.service.VideoInterviewService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Jobmora REST endpoints for viewing recorded VideoInterview invites and uploading candidate WebM answer clips.
 */
@RestController
@RequestMapping("/api/video-interviews")
public class VideoInterviewController {

    private final VideoInterviewService videoInterviewService;

    // Wires Jobmora's VideoInterviewService into this controller.
    public VideoInterviewController(VideoInterviewService videoInterviewService) {
        this.videoInterviewService = videoInterviewService;
    }

    // Lists recorded video interviews for the authenticated user (candidate's invites or recruiter's sent invites).
    @GetMapping("/me")
    public ResponseEntity<List<VideoInterviewResponse>> listMyVideoInterviews(Authentication auth) {
        return ResponseEntity.ok(videoInterviewService.listMyVideoInterviews(auth.getName()));
    }

    // Retrieves a single recorded video interview after verifying candidate or recruiter ownership.
    @GetMapping("/{id}")
    public ResponseEntity<VideoInterviewResponse> fetchVideoInterview(
            @PathVariable Long id,
            Authentication auth
    ) {
        return ResponseEntity.ok(videoInterviewService.getVideoInterview(id, auth.getName()));
    }

    // Uploads a recorded WebM/MP4 video clip (max 50 MB, max 120 seconds) for one question index.
    @PostMapping(value = "/{id}/answers", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<VideoInterviewResponse> uploadVideoAnswerClip(
            @PathVariable Long id,
            @RequestParam("questionIndex") int questionIndex,
            @RequestParam(value = "durationSeconds", defaultValue = "30") int durationSeconds,
            @RequestParam("file") MultipartFile file,
            Authentication auth
    ) {
        VideoInterviewResponse updated = videoInterviewService.uploadVideoAnswer(
                id,
                questionIndex,
                durationSeconds,
                file,
                auth.getName()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(updated);
    }
}
