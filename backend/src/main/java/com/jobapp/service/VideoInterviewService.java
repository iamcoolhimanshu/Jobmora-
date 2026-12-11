package com.jobapp.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobapp.dto.CreateVideoInterviewRequest;
import com.jobapp.dto.ReviewVideoInterviewRequest;
import com.jobapp.dto.VideoAnswerResponse;
import com.jobapp.dto.VideoInterviewResponse;
import com.jobapp.entity.Application;
import com.jobapp.entity.ApplicationStatus;
import com.jobapp.entity.Role;
import com.jobapp.entity.User;
import com.jobapp.entity.VideoAnswer;
import com.jobapp.entity.VideoInterview;
import com.jobapp.entity.VideoInterviewStatus;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.ApplicationRepository;
import com.jobapp.repository.VideoAnswerRepository;
import com.jobapp.repository.VideoInterviewRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Handles asynchronous recorded VideoInterviews: recruiter invites, candidate WebM clip uploads, and recruiter 1-5 ratings.
 */
@Service
public class VideoInterviewService {

    private static final long MAX_VIDEO_BYTES = 50L * 1024 * 1024; // 50 MB max per answer
    private static final int MAX_DURATION_SECONDS = 120; // 2 minutes max per answer

    private final VideoInterviewRepository videoInterviewRepository;
    private final VideoAnswerRepository videoAnswerRepository;
    private final ApplicationRepository applicationRepository;
    private final UserService userService;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;
    private final Path videoStorageDir;

    // Initializes video storage folder under ./uploads/videos and injects required repositories.
    public VideoInterviewService(
            VideoInterviewRepository videoInterviewRepository,
            VideoAnswerRepository videoAnswerRepository,
            ApplicationRepository applicationRepository,
            UserService userService,
            NotificationService notificationService,
            ObjectMapper objectMapper,
            @Value("${app.upload.root:uploads}") String uploadRoot
    ) {
        this.videoInterviewRepository = videoInterviewRepository;
        this.videoAnswerRepository = videoAnswerRepository;
        this.applicationRepository = applicationRepository;
        this.userService = userService;
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
        this.videoStorageDir = Paths.get(uploadRoot, "videos").toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.videoStorageDir);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not create video storage directory");
        }
    }

    // Invites an applicant to record video answers for a job owned by the logged-in recruiter.
    @Transactional
    public VideoInterviewResponse inviteCandidate(
            Long applicationId,
            CreateVideoInterviewRequest request,
            String recruiterEmail
    ) {
        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Application not found"));

        if (!application.getJob().getPostedBy().getId().equals(recruiter.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the job owner can send a video interview invite");
        }

        List<String> cleanQuestions = request.getQuestions().stream()
                .filter(q -> q != null && !q.isBlank())
                .map(String::trim)
                .limit(8)
                .toList();
        if (cleanQuestions.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "At least one non-empty question is required");
        }

        VideoInterview invite = new VideoInterview();
        invite.setApplication(application);
        invite.setRecruiter(recruiter);
        invite.setCandidate(application.getApplicant());
        invite.setStatus(VideoInterviewStatus.INVITED);
        invite.setDeadline(request.getDeadline() != null ? request.getDeadline() : LocalDateTime.now().plusDays(5));
        try {
            invite.setQuestionsJson(objectMapper.writeValueAsString(cleanQuestions));
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not serialize interview questions");
        }

        VideoInterview saved = videoInterviewRepository.save(invite);

        // Advance early-stage applications to INTERVIEW automatically so the pipeline reflects the invite.
        if (application.getStatus() == ApplicationStatus.APPLIED
                || application.getStatus() == ApplicationStatus.VIEWED
                || application.getStatus() == ApplicationStatus.SHORTLISTED) {
            application.setStatus(ApplicationStatus.INTERVIEW);
            applicationRepository.save(application);
        }

        notificationService.createNotification(
                application.getApplicant(),
                "You have been invited to record a Video Interview for " + application.getJob().getTitle()
                        + " at " + application.getJob().getCompany().getName() + "!"
        );

        return toResponse(saved);
    }

    // Lists recorded video interviews for the logged-in user (candidate's invites or recruiter's sent interviews).
    @Transactional(readOnly = true)
    public List<VideoInterviewResponse> listMyVideoInterviews(String userEmail) {
        User user = userService.getUserEntityByEmail(userEmail);
        List<VideoInterview> list = user.getRole() == Role.RECRUITER
                ? videoInterviewRepository.findByRecruiterIdOrderByCreatedAtDesc(user.getId())
                : videoInterviewRepository.findByCandidateIdOrderByCreatedAtDesc(user.getId());
        return list.stream().map(this::toResponse).toList();
    }

    // Retrieves a single video interview after verifying the caller is either the candidate or the recruiter.
    @Transactional(readOnly = true)
    public VideoInterviewResponse getVideoInterview(Long interviewId, String userEmail) {
        User user = userService.getUserEntityByEmail(userEmail);
        VideoInterview interview = videoInterviewRepository.findById(interviewId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Video interview not found"));

        boolean allowed = interview.getCandidate().getId().equals(user.getId())
                || interview.getRecruiter().getId().equals(user.getId());
        if (!allowed) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have permission to view this video interview");
        }
        return toResponse(interview);
    }

    // Stores a candidate's multipart WebM/MP4 answer clip (max 50 MB, max 120s) and marks SUBMITTED once all questions are answered.
    @Transactional
    public VideoInterviewResponse uploadVideoAnswer(
            Long interviewId,
            int questionIndex,
            int durationSeconds,
            MultipartFile file,
            String candidateEmail
    ) {
        User candidate = userService.getUserEntityByEmail(candidateEmail);
        VideoInterview interview = videoInterviewRepository.findById(interviewId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Video interview not found"));

        if (!interview.getCandidate().getId().equals(candidate.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the invited candidate can upload video answers");
        }
        if (interview.getStatus() == VideoInterviewStatus.REVIEWED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This video interview has already been reviewed");
        }
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please upload a recorded video clip");
        }
        if (file.getSize() > MAX_VIDEO_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Video file exceeds the 50 MB maximum limit");
        }
        if (durationSeconds < 0 || durationSeconds > MAX_DURATION_SECONDS) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Each video answer must be 2 minutes (120 seconds) or shorter");
        }

        List<String> questions = parseQuestions(interview.getQuestionsJson());
        if (questionIndex < 0 || questionIndex >= questions.size()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Question index is out of range");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "";
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase(Locale.ROOT) : "answer.webm";
        boolean validVideo = contentType.startsWith("video/") || original.endsWith(".webm") || original.endsWith(".mp4");
        if (!validVideo) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only WebM or MP4 video files are supported");
        }

        String ext = original.endsWith(".mp4") ? ".mp4" : ".webm";
        String storedName = UUID.randomUUID() + ext;
        Path destination = this.videoStorageDir.resolve(storedName).normalize();
        if (!destination.startsWith(this.videoStorageDir)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file path");
        }

        try {
            Files.copy(file.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save recorded video file");
        }

        String videoUrl = "/api/files/videos/" + storedName;

        VideoAnswer answer = videoAnswerRepository
                .findByVideoInterviewIdAndQuestionIndex(interview.getId(), questionIndex)
                .orElseGet(VideoAnswer::new);
        answer.setVideoInterview(interview);
        answer.setQuestionIndex(questionIndex);
        answer.setVideoUrl(videoUrl);
        answer.setDurationSeconds(Math.max(1, durationSeconds));
        answer.setUploadedAt(LocalDateTime.now());
        videoAnswerRepository.save(answer);

        List<VideoAnswer> allAnswers = videoAnswerRepository.findByVideoInterviewIdOrderByQuestionIndexAsc(interview.getId());
        if (allAnswers.size() >= questions.size()) {
            interview.setStatus(VideoInterviewStatus.SUBMITTED);
            notificationService.createNotification(
                    interview.getRecruiter(),
                    candidate.getFullName() + " submitted their recorded Video Interview for "
                            + interview.getApplication().getJob().getTitle() + "."
            );
        } else {
            interview.setStatus(VideoInterviewStatus.IN_PROGRESS);
        }

        VideoInterview updated = videoInterviewRepository.save(interview);
        return toResponse(updated);
    }

    // Saves the recruiter's 1-5 star rating and evaluation notes on a candidate's recorded video interview.
    @Transactional
    public VideoInterviewResponse reviewInterview(
            Long interviewId,
            ReviewVideoInterviewRequest request,
            String recruiterEmail
    ) {
        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        VideoInterview interview = videoInterviewRepository.findById(interviewId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Video interview not found"));

        if (!interview.getRecruiter().getId().equals(recruiter.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the inviting recruiter can review this video interview");
        }

        interview.setRecruiterRating(request.getRating());
        interview.setRecruiterNotes(request.getNotes() != null ? request.getNotes().trim() : null);
        interview.setStatus(VideoInterviewStatus.REVIEWED);
        VideoInterview saved = videoInterviewRepository.save(interview);

        notificationService.createNotification(
                interview.getCandidate(),
                "Your recorded Video Interview for " + interview.getApplication().getJob().getTitle()
                        + " has been reviewed by " + recruiter.getFullName() + "."
        );

        return toResponse(saved);
    }

    // Loads a recorded video file from ./uploads/videos as a Spring Resource for HTML5 <video> streaming.
    public Resource loadVideoResource(String fileName) {
        try {
            Path path = this.videoStorageDir.resolve(fileName).normalize();
            if (!path.startsWith(this.videoStorageDir)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid video file path");
            }
            Resource resource = new UrlResource(path.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Recorded video clip not found");
            }
            return resource;
        } catch (MalformedURLException ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Recorded video clip not found");
        }
    }

    // Parses the stored JSON array of video interview prompts.
    private List<String> parseQuestions(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    // Converts a VideoInterview entity and its uploaded VideoAnswers into a VideoInterviewResponse DTO.
    private VideoInterviewResponse toResponse(VideoInterview interview) {
        Application app = interview.getApplication();
        List<VideoAnswerResponse> answerDtos = videoAnswerRepository
                .findByVideoInterviewIdOrderByQuestionIndexAsc(interview.getId())
                .stream()
                .map(a -> new VideoAnswerResponse(
                        a.getId(),
                        a.getQuestionIndex(),
                        a.getVideoUrl(),
                        a.getDurationSeconds(),
                        a.getUploadedAt()
                ))
                .toList();

        return new VideoInterviewResponse(
                interview.getId(),
                app.getId(),
                app.getJob().getId(),
                app.getJob().getTitle(),
                app.getJob().getCompany().getName(),
                interview.getRecruiter().getId(),
                interview.getRecruiter().getFullName(),
                interview.getCandidate().getId(),
                interview.getCandidate().getFullName(),
                interview.getCandidate().getEmail(),
                interview.getStatus(),
                parseQuestions(interview.getQuestionsJson()),
                interview.getDeadline(),
                interview.getRecruiterRating(),
                interview.getRecruiterNotes(),
                interview.getCreatedAt(),
                answerDtos
        );
    }
}
