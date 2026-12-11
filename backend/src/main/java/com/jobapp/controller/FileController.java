package com.jobapp.controller;

import com.jobapp.dto.ResumeUploadResponse;
import com.jobapp.entity.User;
import com.jobapp.repository.UserRepository;
import com.jobapp.service.FileStorageService;
import com.jobapp.service.VideoInterviewService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * Jobmora endpoints for uploading candidate resume documents (PDF/DOC/DOCX) and serving them for viewing/download.
 */
@RestController
@RequestMapping("/api/files")
public class FileController {

    private final FileStorageService fileStorageService;
    private final VideoInterviewService videoInterviewService;
    private final UserRepository userRepository;

    // Wires Jobmora file storage, video storage, and user lookup into this controller.
    public FileController(
            FileStorageService fileStorageService,
            VideoInterviewService videoInterviewService,
            UserRepository userRepository
    ) {
        this.fileStorageService = fileStorageService;
        this.videoInterviewService = videoInterviewService;
        this.userRepository = userRepository;
    }

    // Uploads a resume document (multipart/form-data) and optionally saves it onto the logged-in user's profile.
    @PostMapping(value = "/resume", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ResumeUploadResponse> uploadCandidateResume(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "saveToProfile", defaultValue = "true") boolean saveToProfile,
            Authentication auth
    ) {
        ResumeUploadResponse stored = fileStorageService.storeResume(file);

        if (saveToProfile && auth != null) {
            userRepository.findByEmail(auth.getName()).ifPresent(User -> {
                User.setResumeUrl(stored.getResumeUrl());
                User.setResumeFileName(stored.getResumeFileName());
                userRepository.save(User);
            });
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(stored);
    }

    // Streams a stored resume document with proper MIME type so PDFs preview in-browser and Word docs download cleanly.
    @GetMapping("/resumes/{fileName:.+}")
    public ResponseEntity<Resource> serveResumeDocument(@PathVariable String fileName) {
        Resource resource = fileStorageService.loadResumeAsResource(fileName);
        String lower = fileName.toLowerCase();

        String contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
        if (lower.endsWith(".pdf")) {
            contentType = MediaType.APPLICATION_PDF_VALUE;
        } else if (lower.endsWith(".docx")) {
            contentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        } else if (lower.endsWith(".doc")) {
            contentType = "application/msword";
        }

        // Strip the 8-char UUID prefix ("abcd1234_") for a clean download filename.
        String displayFileName = fileName.length() > 9 && fileName.charAt(8) == '_'
                ? fileName.substring(9)
                : fileName;

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + displayFileName + "\"")
                .body(resource);
    }

    // Streams a recorded WebM/MP4 candidate video answer clip for in-browser HTML5 <video> playback.
    @GetMapping("/videos/{fileName:.+}")
    public ResponseEntity<Resource> serveRecordedVideoClip(@PathVariable String fileName) {
        Resource resource = videoInterviewService.loadVideoResource(fileName);
        String contentType = fileName.toLowerCase().endsWith(".mp4") ? "video/mp4" : "video/webm";
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fileName + "\"")
                .body(resource);
    }
}
