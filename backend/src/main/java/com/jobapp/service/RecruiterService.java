package com.jobapp.service;

import com.jobapp.dto.ApplicationResponse;
import com.jobapp.dto.JobRequest;
import com.jobapp.dto.JobResponse;
import com.jobapp.dto.RecruiterStatsResponse;
import com.jobapp.entity.Application;
import com.jobapp.entity.ApplicationStatus;
import com.jobapp.entity.Company;
import com.jobapp.entity.Job;
import com.jobapp.entity.User;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.ApplicationRepository;
import com.jobapp.repository.CompanyRepository;
import com.jobapp.repository.JobRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Handles recruiter workflows: creating/editing/closing jobs, reviewing applicants, updating statuses, and stats.
 */
@Service
public class RecruiterService {

    private final JobRepository jobRepository;
    private final CompanyRepository companyRepository;
    private final ApplicationRepository applicationRepository;
    private final UserService userService;
    private final JobService jobService;
    private final ApplicationService applicationService;
    private final NotificationService notificationService;

    // Injects repositories and helper services needed for recruiter job and candidate management.
    public RecruiterService(
            JobRepository jobRepository,
            CompanyRepository companyRepository,
            ApplicationRepository applicationRepository,
            UserService userService,
            JobService jobService,
            ApplicationService applicationService,
            NotificationService notificationService
    ) {
        this.jobRepository = jobRepository;
        this.companyRepository = companyRepository;
        this.applicationRepository = applicationRepository;
        this.userService = userService;
        this.jobService = jobService;
        this.applicationService = applicationService;
        this.notificationService = notificationService;
    }

    // Creates a new active job posting under the recruiter's company.
    @Transactional
    public JobResponse createJob(JobRequest request, String recruiterEmail) {
        validateSalaryAndExperience(request);

        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        Company company = companyRepository.findFirstByOwnerId(recruiter.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "No company profile found for this recruiter"));

        Job job = new Job();
        job.setTitle(request.getTitle().trim());
        job.setDescription(request.getDescription().trim());
        job.setCompany(company);
        job.setLocation(request.getLocation().trim());
        job.setJobType(request.getJobType());
        job.setExperienceMin(request.getExperienceMin());
        job.setExperienceMax(request.getExperienceMax());
        job.setSalaryMin(request.getSalaryMin());
        job.setSalaryMax(request.getSalaryMax());
        job.setSkills(request.getSkills().trim());
        job.setActive(request.getActive() == null || request.getActive());
        job.setPostedBy(recruiter);

        Job savedJob = jobRepository.save(job);
        return jobService.toJobResponse(savedJob, recruiter, null);
    }

    // Updates an existing job after verifying the logged-in recruiter owns it.
    @Transactional
    public JobResponse updateJob(Long jobId, JobRequest request, String recruiterEmail) {
        validateSalaryAndExperience(request);

        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        Job job = getOwnedJob(jobId, recruiter.getId());

        job.setTitle(request.getTitle().trim());
        job.setDescription(request.getDescription().trim());
        job.setLocation(request.getLocation().trim());
        job.setJobType(request.getJobType());
        job.setExperienceMin(request.getExperienceMin());
        job.setExperienceMax(request.getExperienceMax());
        job.setSalaryMin(request.getSalaryMin());
        job.setSalaryMax(request.getSalaryMax());
        job.setSkills(request.getSkills().trim());

        // Allow toggling open/closed status when updating a job.
        if (request.getActive() != null) {
            job.setActive(request.getActive());
        }

        Job updatedJob = jobRepository.save(job);
        return jobService.toJobResponse(updatedJob, recruiter, null);
    }

    // Closes a recruiter's job posting by setting active = false so new applications are blocked.
    @Transactional
    public JobResponse closeJob(Long jobId, String recruiterEmail) {
        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        Job job = getOwnedJob(jobId, recruiter.getId());

        job.setActive(false);
        Job closedJob = jobRepository.save(job);
        return jobService.toJobResponse(closedJob, recruiter, null);
    }

    // Lists all jobs posted by the logged-in recruiter along with each job's application count.
    @Transactional(readOnly = true)
    public List<JobResponse> getMyJobs(String recruiterEmail) {
        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        return jobRepository.findByPostedByIdOrderByCreatedAtDesc(recruiter.getId())
                .stream()
                .map(job -> jobService.toJobResponse(job, recruiter, null))
                .toList();
    }

    // Returns all candidate applications for a specific job owned by the logged-in recruiter.
    @Transactional(readOnly = true)
    public List<ApplicationResponse> getJobApplications(Long jobId, String recruiterEmail) {
        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        Job job = getOwnedJob(jobId, recruiter.getId());

        return applicationRepository.findByJobIdOrderByAppliedAtDesc(job.getId())
                .stream()
                .map(applicationService::toApplicationResponse)
                .toList();
    }

    // Updates an application's status (only allowed for the recruiter who owns the job) and notifies the applicant.
    @Transactional
    public ApplicationResponse updateApplicationStatus(
            Long applicationId,
            ApplicationStatus newStatus,
            String recruiterEmail
    ) {
        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Application not found"));

        // Ensure only the recruiter who posted this job can change its candidates' status.
        if (!application.getJob().getPostedBy().getId().equals(recruiter.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the job owner can update this application's status");
        }

        application.setStatus(newStatus);
        Application updated = applicationRepository.save(application);

        // Automatically notify the job seeker about the status update.
        String message = "Your application for " + application.getJob().getTitle()
                + " at " + application.getJob().getCompany().getName()
                + " is now " + newStatus.name() + ".";
        notificationService.createNotification(application.getApplicant(), message);

        return applicationService.toApplicationResponse(updated);
    }

    // Computes dashboard KPI statistics (total jobs, active jobs, total applications, shortlisted, hired).
    @Transactional(readOnly = true)
    public RecruiterStatsResponse getMyStats(String recruiterEmail) {
        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        Long recruiterId = recruiter.getId();

        long totalJobs = jobRepository.countByPostedById(recruiterId);
        long activeJobs = jobRepository.countByPostedByIdAndActiveTrue(recruiterId);
        long totalApplications = applicationRepository.countByJobPostedById(recruiterId);
        long shortlisted = applicationRepository.countByJobPostedByIdAndStatus(recruiterId, ApplicationStatus.SHORTLISTED);
        long hired = applicationRepository.countByJobPostedByIdAndStatus(recruiterId, ApplicationStatus.HIRED);

        return new RecruiterStatsResponse(totalJobs, activeJobs, totalApplications, shortlisted, hired);
    }

    // Loads a job and throws 403 Forbidden if it does not belong to the requesting recruiter.
    private Job getOwnedJob(Long jobId, Long recruiterId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Job not found"));

        if (!job.getPostedBy().getId().equals(recruiterId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not own this job posting");
        }
        return job;
    }

    // Checks that maximum salary and experience are greater than or equal to their minimums.
    private void validateSalaryAndExperience(JobRequest request) {
        if (request.getExperienceMax() < request.getExperienceMin()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Maximum experience must be greater than or equal to minimum experience");
        }
        if (request.getSalaryMax() < request.getSalaryMin()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Maximum salary must be greater than or equal to minimum salary");
        }
    }
}
