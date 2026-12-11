package com.jobapp.service;

import com.jobapp.dto.ApplicationResponse;
import com.jobapp.dto.ApplyJobRequest;
import com.jobapp.dto.JobResponse;
import com.jobapp.entity.Application;
import com.jobapp.entity.ApplicationStatus;
import com.jobapp.entity.Job;
import com.jobapp.entity.SavedJob;
import com.jobapp.entity.User;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.ApplicationRepository;
import com.jobapp.repository.JobRepository;
import com.jobapp.repository.SavedJobRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Handles job seeker actions: applying to jobs, listing applications, and saving/unsaving jobs.
 */
@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final JobRepository jobRepository;
    private final SavedJobRepository savedJobRepository;
    private final UserService userService;
    private final JobService jobService;
    private final NotificationService notificationService;
    private final SkillBadgeService skillBadgeService;

    // Injects repositories and helper services needed for applications, bookmarks, badges, and notifications.
    public ApplicationService(
            ApplicationRepository applicationRepository,
            JobRepository jobRepository,
            SavedJobRepository savedJobRepository,
            UserService userService,
            JobService jobService,
            NotificationService notificationService,
            SkillBadgeService skillBadgeService
    ) {
        this.applicationRepository = applicationRepository;
        this.jobRepository = jobRepository;
        this.savedJobRepository = savedJobRepository;
        this.userService = userService;
        this.jobService = jobService;
        this.notificationService = notificationService;
        this.skillBadgeService = skillBadgeService;
    }

    // Submits a new application after blocking closed jobs and duplicate applications, and notifies the recruiter.
    @Transactional
    public ApplicationResponse applyToJob(Long jobId, ApplyJobRequest request, String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Job not found"));

        // Block applications to closed/inactive jobs.
        if (!job.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This job posting is closed and no longer accepting applications");
        }

        // Block duplicate applications by the same candidate to the same job (HTTP 409 Conflict).
        if (applicationRepository.existsByJobIdAndApplicantId(jobId, seeker.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "You have already applied to this job");
        }

        // Use the uploaded resume document path, or fall back to the resume saved in the candidate's profile.
        String resumeUrl = request.getResumeUrl();
        String resumeFileName = request.getResumeFileName();
        if (resumeUrl == null || resumeUrl.trim().isEmpty()) {
            resumeUrl = seeker.getResumeUrl();
            resumeFileName = seeker.getResumeFileName();
        } else {
            resumeUrl = resumeUrl.trim();
            resumeFileName = (resumeFileName != null && !resumeFileName.trim().isEmpty())
                    ? resumeFileName.trim()
                    : seeker.getResumeFileName();
        }

        if (resumeUrl == null || resumeUrl.trim().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please upload your resume document (PDF, DOC, or DOCX) before applying");
        }

        Application application = new Application();
        application.setJob(job);
        application.setApplicant(seeker);
        application.setCoverLetter(request.getCoverLetter() != null ? request.getCoverLetter().trim() : null);
        application.setResumeUrl(resumeUrl);
        application.setResumeFileName(resumeFileName);
        application.setStatus(ApplicationStatus.APPLIED);

        Application savedApplication = applicationRepository.save(application);

        // Automatically notify the recruiter who posted this job about the new applicant.
        String notifMessage = "New application from " + seeker.getFullName() + " for " + job.getTitle() + ".";
        notificationService.createNotification(job.getPostedBy(), notifMessage);

        return toApplicationResponse(savedApplication);
    }

    // Returns all job applications submitted by the logged-in job seeker, newest first.
    @Transactional(readOnly = true)
    public List<ApplicationResponse> getMyApplications(String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        return applicationRepository.findByApplicantIdOrderByAppliedAtDesc(seeker.getId())
                .stream()
                .map(this::toApplicationResponse)
                .toList();
    }

    // Bookmarks a job for the logged-in job seeker (idempotent if already saved).
    @Transactional
    public void saveJob(Long jobId, String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Job not found"));

        if (!savedJobRepository.existsByUserIdAndJobId(seeker.getId(), jobId)) {
            SavedJob savedJob = new SavedJob();
            savedJob.setUser(seeker);
            savedJob.setJob(job);
            savedJobRepository.save(savedJob);
        }
    }

    // Removes a saved job bookmark for the logged-in job seeker.
    @Transactional
    public void unsaveJob(Long jobId, String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        savedJobRepository.findByUserIdAndJobId(seeker.getId(), jobId)
                .ifPresent(savedJobRepository::delete);
    }

    // Lists all jobs bookmarked by the logged-in job seeker.
    @Transactional(readOnly = true)
    public List<JobResponse> getMySavedJobs(String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        return savedJobRepository.findByUserIdOrderByIdDesc(seeker.getId())
                .stream()
                .map(savedJob -> jobService.toJobResponse(savedJob.getJob(), seeker, null))
                .toList();
    }

    // Converts an Application entity into an ApplicationResponse DTO containing job, applicant, match%, and badges.
    public ApplicationResponse toApplicationResponse(Application application) {
        Job job = application.getJob();
        User applicant = application.getApplicant();
        Integer matchPct = computeSkillMatchPercent(job.getSkills(), applicant.getSkills());

        return new ApplicationResponse(
                application.getId(),
                job.getId(),
                job.getTitle(),
                job.getCompany().getName(),
                job.getCompany().getLogoUrl(),
                job.getLocation(),
                job.getJobType(),
                job.getSalaryMin(),
                job.getSalaryMax(),
                applicant.getId(),
                applicant.getFullName(),
                applicant.getEmail(),
                applicant.getPhone(),
                applicant.getHeadline(),
                applicant.getLocation(),
                applicant.getSkills(),
                application.getCoverLetter(),
                application.getResumeUrl(),
                application.getResumeFileName(),
                application.getStatus(),
                application.getAppliedAt(),
                matchPct,
                skillBadgeService.getBadgesForUserId(applicant.getId())
        );
    }

    // Computes case-insensitive skill overlap percentage between job skills and candidate skills.
    private int computeSkillMatchPercent(String jobSkillsCsv, String userSkillsCsv) {
        if (jobSkillsCsv == null || jobSkillsCsv.isBlank()) {
            return 100;
        }
        java.util.Set<String> userSet = new java.util.HashSet<>();
        if (userSkillsCsv != null) {
            for (String s : userSkillsCsv.split(",")) {
                String clean = s.trim().toLowerCase();
                if (!clean.isEmpty()) userSet.add(clean);
            }
        }
        java.util.Set<String> jobSet = new java.util.HashSet<>();
        for (String s : jobSkillsCsv.split(",")) {
            String clean = s.trim().toLowerCase();
            if (!clean.isEmpty()) jobSet.add(clean);
        }
        if (jobSet.isEmpty()) return 100;
        long matched = jobSet.stream().filter(userSet::contains).count();
        return (int) Math.round((matched * 100.0) / jobSet.size());
    }
}
