package com.jobapp.service;

import com.jobapp.dto.LiveInterviewResponse;
import com.jobapp.dto.ScheduleLiveInterviewRequest;
import com.jobapp.entity.Application;
import com.jobapp.entity.ApplicationStatus;
import com.jobapp.entity.LiveInterview;
import com.jobapp.entity.LiveInterviewStatus;
import com.jobapp.entity.User;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.ApplicationRepository;
import com.jobapp.repository.LiveInterviewRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Manages scheduled two-participant WebRTC LiveInterview rooms and verifies strict participant ownership.
 */
@Service
public class LiveInterviewService {

    private final LiveInterviewRepository liveInterviewRepository;
    private final ApplicationRepository applicationRepository;
    private final UserService userService;
    private final NotificationService notificationService;

    // Injects repositories, user service, and notification helper.
    public LiveInterviewService(
            LiveInterviewRepository liveInterviewRepository,
            ApplicationRepository applicationRepository,
            UserService userService,
            NotificationService notificationService
    ) {
        this.liveInterviewRepository = liveInterviewRepository;
        this.applicationRepository = applicationRepository;
        this.userService = userService;
        this.notificationService = notificationService;
    }

    // Schedules a WebRTC live interview slot for an applicant and notifies the candidate with the room code.
    @Transactional
    public LiveInterviewResponse scheduleLiveInterview(
            Long applicationId,
            ScheduleLiveInterviewRequest request,
            String recruiterEmail
    ) {
        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Application not found"));

        if (!application.getJob().getPostedBy().getId().equals(recruiter.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the job owner can schedule a live interview");
        }

        String roomCode = "jm-" + UUID.randomUUID().toString().substring(0, 10);

        LiveInterview live = new LiveInterview();
        live.setApplication(application);
        live.setRecruiter(recruiter);
        live.setCandidate(application.getApplicant());
        live.setScheduledAt(request.getScheduledAt());
        live.setRoomCode(roomCode);
        live.setStatus(LiveInterviewStatus.SCHEDULED);
        LiveInterview saved = liveInterviewRepository.save(live);

        if (application.getStatus() == ApplicationStatus.APPLIED
                || application.getStatus() == ApplicationStatus.VIEWED
                || application.getStatus() == ApplicationStatus.SHORTLISTED) {
            application.setStatus(ApplicationStatus.INTERVIEW);
            applicationRepository.save(application);
        }

        notificationService.createNotification(
                application.getApplicant(),
                "Live Video Interview scheduled for " + application.getJob().getTitle()
                        + " (Room: " + roomCode + "). Join from your Interviews page!"
        );

        return toResponse(saved);
    }

    // Lists all scheduled or past live interviews where the logged-in user is either the candidate or recruiter.
    @Transactional(readOnly = true)
    public List<LiveInterviewResponse> listMyLiveInterviews(String userEmail) {
        User user = userService.getUserEntityByEmail(userEmail);
        return liveInterviewRepository
                .findByCandidateIdOrRecruiterIdOrderByScheduledAtDesc(user.getId(), user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Loads a live interview room by roomCode after verifying the caller is one of the two participants.
    @Transactional
    public LiveInterviewResponse joinRoom(String roomCode, String userEmail) {
        LiveInterview live = getAuthorizedRoom(roomCode, userEmail);
        if (live.getStatus() == LiveInterviewStatus.SCHEDULED) {
            live.setStatus(LiveInterviewStatus.LIVE);
            live = liveInterviewRepository.save(live);
        }
        return toResponse(live);
    }

    // Marks a live interview session as ENDED when either participant hangs up.
    @Transactional
    public LiveInterviewResponse endRoom(String roomCode, String userEmail) {
        LiveInterview live = getAuthorizedRoom(roomCode, userEmail);
        live.setStatus(LiveInterviewStatus.ENDED);
        return toResponse(liveInterviewRepository.save(live));
    }

    // Verifies that a room exists and the authenticated user is strictly the recruiter or candidate.
    @Transactional(readOnly = true)
    public LiveInterview getAuthorizedRoom(String roomCode, String userEmail) {
        User user = userService.getUserEntityByEmail(userEmail);
        LiveInterview live = liveInterviewRepository.findByRoomCode(roomCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Live interview room not found"));

        boolean isParticipant = live.getCandidate().getId().equals(user.getId())
                || live.getRecruiter().getId().equals(user.getId());
        if (!isParticipant) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Access denied: only the scheduled recruiter and candidate can join this room");
        }
        return live;
    }

    // Converts a LiveInterview entity into a LiveInterviewResponse DTO.
    private LiveInterviewResponse toResponse(LiveInterview live) {
        Application app = live.getApplication();
        return new LiveInterviewResponse(
                live.getId(),
                app.getId(),
                app.getJob().getId(),
                app.getJob().getTitle(),
                app.getJob().getCompany().getName(),
                live.getRecruiter().getId(),
                live.getRecruiter().getFullName(),
                live.getRecruiter().getEmail(),
                live.getCandidate().getId(),
                live.getCandidate().getFullName(),
                live.getCandidate().getEmail(),
                live.getScheduledAt(),
                live.getRoomCode(),
                live.getStatus(),
                live.getCreatedAt()
        );
    }
}
