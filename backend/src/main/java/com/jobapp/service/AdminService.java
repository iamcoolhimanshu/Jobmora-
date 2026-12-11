package com.jobapp.service;

import com.jobapp.dto.AdminStatsResponse;
import com.jobapp.dto.JobResponse;
import com.jobapp.dto.UserResponse;
import com.jobapp.entity.Conversation;
import com.jobapp.entity.Job;
import com.jobapp.entity.Role;
import com.jobapp.entity.VideoInterview;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.ApplicationRepository;
import com.jobapp.repository.CompanyRepository;
import com.jobapp.repository.ConversationRepository;
import com.jobapp.repository.JobRepository;
import com.jobapp.repository.LiveInterviewRepository;
import com.jobapp.repository.MessageRepository;
import com.jobapp.repository.SavedJobRepository;
import com.jobapp.repository.UserRepository;
import com.jobapp.repository.VideoAnswerRepository;
import com.jobapp.repository.VideoInterviewRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Handles platform administration actions: viewing all users and jobs, removing jobs, and viewing global stats.
 */
@Service
public class AdminService {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final SavedJobRepository savedJobRepository;
    private final VideoInterviewRepository videoInterviewRepository;
    private final VideoAnswerRepository videoAnswerRepository;
    private final LiveInterviewRepository liveInterviewRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final UserService userService;
    private final JobService jobService;

    // Injects repositories and mappers needed for admin moderation and analytics.
    public AdminService(
            UserRepository userRepository,
            CompanyRepository companyRepository,
            JobRepository jobRepository,
            ApplicationRepository applicationRepository,
            SavedJobRepository savedJobRepository,
            VideoInterviewRepository videoInterviewRepository,
            VideoAnswerRepository videoAnswerRepository,
            LiveInterviewRepository liveInterviewRepository,
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            UserService userService,
            JobService jobService
    ) {
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.savedJobRepository = savedJobRepository;
        this.videoInterviewRepository = videoInterviewRepository;
        this.videoAnswerRepository = videoAnswerRepository;
        this.liveInterviewRepository = liveInterviewRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.userService = userService;
        this.jobService = jobService;
    }

    // Returns every registered user on the platform, newest first.
    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(userService::toUserResponse)
                .toList();
    }

    // Returns all jobs (both active and closed) for moderation on the Admin dashboard.
    @Transactional(readOnly = true)
    public List<JobResponse> getAllJobs() {
        return jobRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(job -> jobService.toJobResponse(job, null, null))
                .toList();
    }

    // Permanently deletes a job along with its dependent applications and bookmarks to maintain DB integrity.
    @Transactional
    public void deleteJob(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Job not found"));

        // Clean up child foreign-key records (chats, video/live interviews, applications, bookmarks) before deleting the job row.
        List<Conversation> linkedConversations = conversationRepository.findByJobId(job.getId());
        for (Conversation convo : linkedConversations) {
            messageRepository.deleteByConversationId(convo.getId());
        }
        conversationRepository.deleteAll(linkedConversations);

        List<VideoInterview> linkedVideos = videoInterviewRepository.findByApplicationJobId(job.getId());
        for (VideoInterview vi : linkedVideos) {
            videoAnswerRepository.deleteByVideoInterviewId(vi.getId());
        }
        videoInterviewRepository.deleteAll(linkedVideos);
        liveInterviewRepository.deleteByApplicationJobId(job.getId());
        applicationRepository.deleteByJobId(job.getId());
        savedJobRepository.deleteByJobId(job.getId());
        jobRepository.delete(job);
    }

    // Aggregates platform-wide user, company, job, and application totals for the Admin dashboard.
    @Transactional(readOnly = true)
    public AdminStatsResponse getPlatformStats() {
        long totalUsers = userRepository.count();
        long totalJobSeekers = userRepository.countByRole(Role.JOB_SEEKER);
        long totalRecruiters = userRepository.countByRole(Role.RECRUITER);
        long totalCompanies = companyRepository.count();
        long totalJobs = jobRepository.count();
        long activeJobs = jobRepository.countByActiveTrue();
        long totalApplications = applicationRepository.count();

        return new AdminStatsResponse(
                totalUsers,
                totalJobSeekers,
                totalRecruiters,
                totalCompanies,
                totalJobs,
                activeJobs,
                totalApplications
        );
    }
}
