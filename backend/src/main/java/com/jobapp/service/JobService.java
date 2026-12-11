package com.jobapp.service;

import com.jobapp.dto.CompanyResponse;
import com.jobapp.dto.JobMatchResponse;
import com.jobapp.dto.JobPageResponse;
import com.jobapp.dto.JobResponse;
import com.jobapp.dto.PublicStatsResponse;
import com.jobapp.entity.Company;
import com.jobapp.entity.Job;
import com.jobapp.entity.JobType;
import com.jobapp.entity.Role;
import com.jobapp.entity.User;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.ApplicationRepository;
import com.jobapp.repository.CompanyRepository;
import com.jobapp.repository.JobRepository;
import com.jobapp.repository.JobSpecification;
import com.jobapp.repository.SavedJobRepository;
import com.jobapp.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Handles public job search, job detail retrieval, skill-based job recommendations, and homepage stats.
 */
@Service
public class JobService {

    private final JobRepository jobRepository;
    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final ApplicationRepository applicationRepository;
    private final SavedJobRepository savedJobRepository;
    private final UserService userService;

    // Injects repositories and UserService needed for job search, details, and skill matching.
    public JobService(
            JobRepository jobRepository,
            CompanyRepository companyRepository,
            UserRepository userRepository,
            ApplicationRepository applicationRepository,
            SavedJobRepository savedJobRepository,
            UserService userService
    ) {
        this.jobRepository = jobRepository;
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.applicationRepository = applicationRepository;
        this.savedJobRepository = savedJobRepository;
        this.userService = userService;
    }

    // Searches active jobs using optional filters and returns a paginated list sorted newest first.
    @Transactional(readOnly = true)
    public JobPageResponse searchJobs(
            String keyword,
            String location,
            JobType jobType,
            Integer minSalary,
            Integer maxExperience,
            int page,
            int size,
            String currentUserEmail
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        Specification<Job> spec = JobSpecification.filterJobs(keyword, location, jobType, minSalary, maxExperience);
        Page<Job> jobPage = jobRepository.findAll(spec, pageable);

        User currentUser = findOptionalUser(currentUserEmail);

        List<JobResponse> items = jobPage.getContent().stream()
                .map(job -> toJobResponse(job, currentUser, null))
                .toList();

        return new JobPageResponse(
                items,
                jobPage.getNumber(),
                jobPage.getSize(),
                jobPage.getTotalElements(),
                jobPage.getTotalPages(),
                jobPage.isLast()
        );
    }

    // Returns full details for a single job posting, including saved/applied flags if the user is logged in.
    @Transactional(readOnly = true)
    public JobResponse getJobById(Long jobId, String currentUserEmail) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Job not found"));

        User currentUser = findOptionalUser(currentUserEmail);
        return toJobResponse(job, currentUser, null);
    }

    // Finds active jobs matching the job seeker's skills and ranks them by highest match percentage first.
    @Transactional(readOnly = true)
    public List<JobResponse> getRecommendedJobs(String userEmail) {
        User seeker = userService.getUserEntityByEmail(userEmail);
        Set<String> userSkillSet = parseSkills(seeker.getSkills());

        // If the candidate has not added any skills yet, return an empty list so the UI can prompt them.
        if (userSkillSet.isEmpty()) {
            return List.of();
        }

        List<Job> activeJobs = jobRepository.findByActiveTrueOrderByCreatedAtDesc();
        List<JobResponse> recommended = new ArrayList<>();

        for (Job job : activeJobs) {
            int matchPercent = calculateMatchPercent(job.getSkills(), userSkillSet);
            if (matchPercent > 0) {
                recommended.add(toJobResponse(job, seeker, matchPercent));
            }
        }

        // Sort highest match percentage first, then newest posting first.
        recommended.sort(
                Comparator.comparing(JobResponse::getMatchPercent, Comparator.reverseOrder())
                        .thenComparing(JobResponse::getCreatedAt, Comparator.reverseOrder())
        );

        return recommended;
    }

    // Returns high-level public counts displayed in the Home page statistics strip.
    @Transactional(readOnly = true)
    public PublicStatsResponse getPublicStats() {
        long activeJobs = jobRepository.countByActiveTrue();
        long totalCompanies = companyRepository.count();
        long totalCandidates = userRepository.countByRole(Role.JOB_SEEKER);
        return new PublicStatsResponse(activeJobs, totalCompanies, totalCandidates);
    }

    // Converts a Job entity into a JobResponse DTO with company info, applicant count, and user flags.
    public JobResponse toJobResponse(Job job, User currentUser, Integer matchPercent) {
        Company company = job.getCompany();
        CompanyResponse companyResponse = new CompanyResponse(
                company.getId(),
                company.getName(),
                company.getLogoUrl(),
                company.getWebsite(),
                company.getAbout(),
                company.getLocation()
        );

        long applicationCount = applicationRepository.countByJobId(job.getId());
        boolean saved = false;
        boolean applied = false;
        Integer computedMatch = matchPercent;

        if (currentUser != null && currentUser.getRole() == Role.JOB_SEEKER) {
            saved = savedJobRepository.existsByUserIdAndJobId(currentUser.getId(), job.getId());
            applied = applicationRepository.existsByJobIdAndApplicantId(job.getId(), currentUser.getId());
            // Populate live matchPercent on job cards and job detail whenever a logged-in Job Seeker views jobs.
            if (computedMatch == null) {
                Set<String> seekerSkills = parseSkills(currentUser.getSkills());
                if (!seekerSkills.isEmpty()) {
                    computedMatch = calculateMatchPercent(job.getSkills(), seekerSkills);
                }
            }
        }

        return new JobResponse(
                job.getId(),
                job.getTitle(),
                job.getDescription(),
                companyResponse,
                job.getLocation(),
                job.getJobType(),
                job.getExperienceMin(),
                job.getExperienceMax(),
                job.getSalaryMin(),
                job.getSalaryMax(),
                job.getSkills(),
                job.isActive(),
                job.getPostedBy().getId(),
                job.getPostedBy().getFullName(),
                job.getCreatedAt(),
                applicationCount,
                computedMatch,
                saved,
                applied
        );
    }

    // Computes matchPercent, matchedSkills, missingSkills, and an actionable suggestion for GET /api/jobs/{id}/match.
    @Transactional(readOnly = true)
    public JobMatchResponse getJobMatchBreakdown(Long jobId, String seekerEmail) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Job not found"));
        User seeker = userService.getUserEntityByEmail(seekerEmail);

        Set<String> userSkillsLower = parseSkills(seeker.getSkills());
        List<String> matchedSkills = new ArrayList<>();
        List<String> missingSkills = new ArrayList<>();

        if (job.getSkills() != null && !job.getSkills().trim().isEmpty()) {
            Set<String> seenJobSkill = new HashSet<>();
            for (String rawSkill : job.getSkills().split(",")) {
                String displaySkill = rawSkill.trim();
                String lowerSkill = displaySkill.toLowerCase();
                if (!displaySkill.isEmpty() && seenJobSkill.add(lowerSkill)) {
                    if (userSkillsLower.contains(lowerSkill)) {
                        matchedSkills.add(displaySkill);
                    } else {
                        missingSkills.add(displaySkill);
                    }
                }
            }
        }

        int totalRequired = matchedSkills.size() + missingSkills.size();
        // Simple match formula: matchedSkills / totalJobSkills * 100.
        int matchPercent = totalRequired == 0
                ? 100
                : (int) Math.round((matchedSkills.size() * 100.0) / totalRequired);

        String suggestion;
        if (userSkillsLower.isEmpty()) {
            suggestion = "Add your technical skills on your Profile page to unlock accurate match scoring.";
        } else if (missingSkills.isEmpty()) {
            suggestion = "100% skill fit! Take a Skill Test to earn Verified Badges before submitting your application.";
        } else {
            suggestion = "Strengthen your match by adding or practicing: "
                    + String.join(", ", missingSkills.subList(0, Math.min(3, missingSkills.size()))) + ".";
        }

        return new JobMatchResponse(
                job.getId(),
                job.getTitle(),
                matchPercent,
                matchedSkills,
                missingSkills,
                suggestion
        );
    }

    // Calculates matchPercent = (matchedSkills / totalJobSkills) * 100 using case-insensitive comparison.
    private int calculateMatchPercent(String jobSkillsCsv, Set<String> userSkills) {
        Set<String> jobSkills = parseSkills(jobSkillsCsv);
        if (jobSkills.isEmpty()) {
            return 0;
        }

        int matchedCount = 0;
        for (String skill : jobSkills) {
            if (userSkills.contains(skill)) {
                matchedCount++;
            }
        }

        // Convert ratio to an integer percentage between 0 and 100.
        return (int) Math.round((matchedCount * 100.0) / jobSkills.size());
    }

    // Splits a comma-separated skill string into a clean lowercase Set without blanks.
    private Set<String> parseSkills(String skillsCsv) {
        Set<String> result = new HashSet<>();
        if (skillsCsv == null || skillsCsv.trim().isEmpty()) {
            return result;
        }

        String[] parts = skillsCsv.split(",");
        for (String rawSkill : parts) {
            String cleaned = rawSkill.trim().toLowerCase();
            if (!cleaned.isEmpty()) {
                result.add(cleaned);
            }
        }
        return result;
    }

    // Looks up the logged-in user if an email is present; returns null for anonymous visitors.
    private User findOptionalUser(String email) {
        if (email == null || email.trim().isEmpty()) {
            return null;
        }
        return userRepository.findByEmail(email).orElse(null);
    }
}
