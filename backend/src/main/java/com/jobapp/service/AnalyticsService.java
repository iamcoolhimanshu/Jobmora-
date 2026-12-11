package com.jobapp.service;

import com.jobapp.dto.AdminAnalyticsResponse;
import com.jobapp.dto.CandidateScreeningSummaryResponse;
import com.jobapp.dto.RecruiterAnalyticsResponse;
import com.jobapp.dto.SeekerAnalyticsResponse;
import com.jobapp.entity.Application;
import com.jobapp.entity.ApplicationStatus;
import com.jobapp.entity.Job;
import com.jobapp.entity.MockInterview;
import com.jobapp.entity.MockInterviewStatus;
import com.jobapp.entity.ResumeAnalysis;
import com.jobapp.entity.Role;
import com.jobapp.entity.TestAttempt;
import com.jobapp.entity.User;
import com.jobapp.repository.ApplicationRepository;
import com.jobapp.repository.JobRepository;
import com.jobapp.repository.MockInterviewRepository;
import com.jobapp.repository.ResumeAnalysisRepository;
import com.jobapp.repository.SkillBadgeRepository;
import com.jobapp.repository.TestAttemptRepository;
import com.jobapp.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Computes role-specific dashboard analytics for Recruiters, Job Seekers, and Administrators.
 */
@Service
public class AnalyticsService {

    private static final DateTimeFormatter SHORT_DAY_FMT = DateTimeFormatter.ofPattern("MMM d");

    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final TestAttemptRepository testAttemptRepository;
    private final MockInterviewRepository mockInterviewRepository;
    private final ResumeAnalysisRepository resumeAnalysisRepository;
    private final SkillBadgeRepository skillBadgeRepository;
    private final SkillBadgeService skillBadgeService;
    private final UserService userService;

    // Injects repositories required to aggregate recruiter, seeker, and admin charts.
    public AnalyticsService(
            JobRepository jobRepository,
            ApplicationRepository applicationRepository,
            UserRepository userRepository,
            TestAttemptRepository testAttemptRepository,
            MockInterviewRepository mockInterviewRepository,
            ResumeAnalysisRepository resumeAnalysisRepository,
            SkillBadgeRepository skillBadgeRepository,
            SkillBadgeService skillBadgeService,
            UserService userService
    ) {
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.testAttemptRepository = testAttemptRepository;
        this.mockInterviewRepository = mockInterviewRepository;
        this.resumeAnalysisRepository = resumeAnalysisRepository;
        this.skillBadgeRepository = skillBadgeRepository;
        this.skillBadgeService = skillBadgeService;
        this.userService = userService;
    }

    // Aggregates recruiter analytics: daily applications, hiring funnel, top jobs, avg time-to-hire, and avg match %.
    @Transactional(readOnly = true)
    public RecruiterAnalyticsResponse getRecruiterAnalytics(String recruiterEmail, int days) {
        int safeDays = clampDays(days);
        User recruiter = userService.getUserEntityByEmail(recruiterEmail);
        List<Job> myJobs = jobRepository.findByPostedByIdOrderByCreatedAtDesc(recruiter.getId());

        List<Application> allApps = new ArrayList<>();
        for (Job job : myJobs) {
            allApps.addAll(applicationRepository.findByJobIdOrderByAppliedAtDesc(job.getId()));
        }

        // 1. Applications per day over the selected window (default 30 days)
        LocalDate today = LocalDate.now();
        LocalDate startDay = today.minusDays(safeDays - 1L);
        Map<LocalDate, Long> countsByDay = new LinkedHashMap<>();
        for (int i = 0; i < safeDays; i++) {
            countsByDay.put(startDay.plusDays(i), 0L);
        }
        for (Application app : allApps) {
            if (app.getAppliedAt() != null) {
                LocalDate day = app.getAppliedAt().toLocalDate();
                if (!day.isBefore(startDay) && !day.isAfter(today)) {
                    countsByDay.put(day, countsByDay.getOrDefault(day, 0L) + 1L);
                }
            }
        }
        List<Map<String, Object>> applicationsPerDay = countsByDay.entrySet().stream()
                .map(e -> mapOf("date", e.getKey().format(SHORT_DAY_FMT), "count", e.getValue()))
                .toList();

        // 2. Cumulative Hiring Funnel (Applied -> Viewed+ -> Shortlisted+ -> Interview+ -> Hired)
        long totalApplied = allApps.size();
        long viewedOrBeyond = allApps.stream().filter(a -> stageRank(a.getStatus()) >= 2).count();
        long shortlistedOrBeyond = allApps.stream().filter(a -> stageRank(a.getStatus()) >= 3).count();
        long interviewOrBeyond = allApps.stream().filter(a -> stageRank(a.getStatus()) >= 4).count();
        long hiredCount = allApps.stream().filter(a -> a.getStatus() == ApplicationStatus.HIRED).count();

        List<Map<String, Object>> funnel = List.of(
                mapOf("stage", "Applied", "count", totalApplied),
                mapOf("stage", "Viewed", "count", viewedOrBeyond),
                mapOf("stage", "Shortlisted", "count", shortlistedOrBeyond),
                mapOf("stage", "Interview", "count", interviewOrBeyond),
                mapOf("stage", "Hired", "count", hiredCount)
        );

        // 3. Top jobs by application volume
        List<Map<String, Object>> topJobs = myJobs.stream()
                .map(j -> {
                    long count = applicationRepository.countByJobId(j.getId());
                    return mapOf("jobTitle", shorten(j.getTitle(), 28), "applications", count);
                })
                .sorted((a, b) -> Long.compare((Long) b.get("applications"), (Long) a.get("applications")))
                .limit(5)
                .toList();

        // 4. Average time-to-hire (days) & average candidate skill match %
        double totalHireDays = 0.0;
        int hiredWithTimestamps = 0;
        int totalMatchSum = 0;

        for (Application app : allApps) {
            totalMatchSum += computeMatch(app.getJob().getSkills(), app.getApplicant().getSkills());
            if (app.getStatus() == ApplicationStatus.HIRED && app.getAppliedAt() != null) {
                LocalDateTime end = app.getUpdatedAt() != null ? app.getUpdatedAt() : LocalDateTime.now();
                double daysTaken = Math.max(0.1, Duration.between(app.getAppliedAt(), end).toHours() / 24.0);
                totalHireDays += daysTaken;
                hiredWithTimestamps++;
            }
        }

        double avgTimeToHire = hiredWithTimestamps > 0
                ? Math.round((totalHireDays / hiredWithTimestamps) * 10.0) / 10.0
                : 0.0;
        int avgMatch = allApps.isEmpty() ? 0 : (int) Math.round((double) totalMatchSum / allApps.size());

        return new RecruiterAnalyticsResponse(
                applicationsPerDay,
                funnel,
                topJobs,
                avgTimeToHire,
                avgMatch,
                totalApplied,
                hiredCount
        );
    }

    // Aggregates personal analytics for a Job Seeker: applications by status, test scores, mock trends, and profile strength.
    @Transactional(readOnly = true)
    public SeekerAnalyticsResponse getSeekerAnalytics(String seekerEmail, int days) {
        int safeDays = clampDays(days);
        LocalDateTime cutoff = LocalDateTime.now().minusDays(safeDays);
        User seeker = userService.getUserEntityByEmail(seekerEmail);

        List<Application> apps = applicationRepository.findByApplicantIdOrderByAppliedAtDesc(seeker.getId());
        Map<String, Long> statusMap = new LinkedHashMap<>();
        for (ApplicationStatus st : ApplicationStatus.values()) {
            statusMap.put(st.name(), 0L);
        }
        for (Application app : apps) {
            statusMap.put(app.getStatus().name(), statusMap.getOrDefault(app.getStatus().name(), 0L) + 1L);
        }
        List<Map<String, Object>> applicationsByStatus = statusMap.entrySet().stream()
                .map(e -> mapOf("status", e.getKey(), "count", e.getValue()))
                .toList();

        // Skill test scores over time (chronological)
        List<TestAttempt> attempts = testAttemptRepository.findByUserIdOrderByStartedAtDesc(seeker.getId());
        List<Map<String, Object>> skillScores = attempts.stream()
                .filter(a -> a.getSubmittedAt() != null && a.getScorePercent() != null && a.getSubmittedAt().isAfter(cutoff))
                .sorted(Comparator.comparing(TestAttempt::getSubmittedAt))
                .map(a -> mapOf(
                        "date", a.getSubmittedAt().format(SHORT_DAY_FMT),
                        "skill", a.getSkillTest().getSkill(),
                        "scorePercent", a.getScorePercent()
                ))
                .toList();

        // Mock interview score trend (chronological)
        List<MockInterview> mocks = mockInterviewRepository.findByUserIdOrderByCreatedAtDesc(seeker.getId());
        List<Map<String, Object>> mockTrend = mocks.stream()
                .filter(m -> m.getStatus() == MockInterviewStatus.COMPLETED && m.getOverallScore() != null && m.getCreatedAt().isAfter(cutoff))
                .sorted(Comparator.comparing(MockInterview::getCreatedAt))
                .map(m -> mapOf(
                        "date", m.getCreatedAt().format(SHORT_DAY_FMT),
                        "role", shorten(m.getRole(), 22),
                        "overallScore", m.getOverallScore()
                ))
                .toList();

        long badgeCount = skillBadgeRepository.countByUserIdAndExpiresAtAfter(seeker.getId(), LocalDateTime.now());
        int profileStrength = computeProfileStrength(seeker);

        List<ResumeAnalysis> analyses = resumeAnalysisRepository.findByUserIdOrderByCreatedAtDesc(seeker.getId());
        Integer latestAts = analyses.isEmpty() ? null : analyses.get(0).getAtsScore();

        return new SeekerAnalyticsResponse(
                applicationsByStatus,
                skillScores,
                mockTrend,
                badgeCount,
                profileStrength,
                latestAts
        );
    }

    // Aggregates platform-wide Admin analytics: users per role, jobs per day, top skills, and skill test pass rate.
    @Transactional(readOnly = true)
    public AdminAnalyticsResponse getAdminAnalytics(int days) {
        int safeDays = clampDays(days);

        List<Map<String, Object>> usersPerRole = List.of(
                mapOf("role", "Job Seekers", "count", userRepository.countByRole(Role.JOB_SEEKER)),
                mapOf("role", "Recruiters", "count", userRepository.countByRole(Role.RECRUITER)),
                mapOf("role", "Admins", "count", userRepository.countByRole(Role.ADMIN))
        );

        List<Job> allJobs = jobRepository.findAllByOrderByCreatedAtDesc();
        LocalDate today = LocalDate.now();
        LocalDate startDay = today.minusDays(safeDays - 1L);
        Map<LocalDate, Long> jobDayCounts = new LinkedHashMap<>();
        for (int i = 0; i < safeDays; i++) {
            jobDayCounts.put(startDay.plusDays(i), 0L);
        }

        Map<String, Long> skillFreq = new HashMap<>();
        Map<String, String> skillDisplay = new HashMap<>();

        for (Job job : allJobs) {
            if (job.getCreatedAt() != null) {
                LocalDate day = job.getCreatedAt().toLocalDate();
                if (!day.isBefore(startDay) && !day.isAfter(today)) {
                    jobDayCounts.put(day, jobDayCounts.getOrDefault(day, 0L) + 1L);
                }
            }
            if (job.getSkills() != null) {
                for (String raw : job.getSkills().split(",")) {
                    String clean = raw.trim();
                    String lower = clean.toLowerCase(Locale.ROOT);
                    if (!lower.isEmpty()) {
                        skillDisplay.putIfAbsent(lower, clean);
                        skillFreq.put(lower, skillFreq.getOrDefault(lower, 0L) + 1L);
                    }
                }
            }
        }

        List<Map<String, Object>> jobsPerDay = jobDayCounts.entrySet().stream()
                .map(e -> mapOf("date", e.getKey().format(SHORT_DAY_FMT), "count", e.getValue()))
                .toList();

        List<Map<String, Object>> topSkills = skillFreq.entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue(), a.getValue()))
                .limit(8)
                .map(e -> mapOf("skill", skillDisplay.get(e.getKey()), "jobCount", e.getValue()))
                .toList();

        long totalTests = testAttemptRepository.countBySubmittedAtIsNotNull();
        long passedTests = testAttemptRepository.countBySubmittedAtIsNotNullAndPassedTrue();
        int passRate = totalTests == 0 ? 0 : (int) Math.round((passedTests * 100.0) / totalTests);

        return new AdminAnalyticsResponse(
                usersPerRole,
                jobsPerDay,
                topSkills,
                passRate,
                totalTests,
                passedTests
        );
    }

    // Summarizes a candidate's verified badges, skill test score, and mock readiness for the Recruiter Kanban drawer.
    @Transactional(readOnly = true)
    public CandidateScreeningSummaryResponse getCandidateScreeningSummary(Long candidateId) {
        User candidate = userRepository.findById(candidateId).orElse(null);
        if (candidate == null) {
            return new CandidateScreeningSummaryResponse(candidateId, "Candidate", List.of(), 0, null, 0, null);
        }

        List<TestAttempt> attempts = testAttemptRepository.findByUserIdOrderByStartedAtDesc(candidateId)
                .stream()
                .filter(a -> a.getSubmittedAt() != null && a.getScorePercent() != null)
                .toList();
        Integer bestTest = attempts.stream()
                .map(TestAttempt::getScorePercent)
                .max(Integer::compareTo)
                .orElse(null);

        List<MockInterview> mocks = mockInterviewRepository.findByUserIdOrderByCreatedAtDesc(candidateId)
                .stream()
                .filter(m -> m.getStatus() == MockInterviewStatus.COMPLETED && m.getOverallScore() != null)
                .toList();
        Integer bestMock = mocks.stream()
                .map(MockInterview::getOverallScore)
                .max(Integer::compareTo)
                .orElse(null);

        return new CandidateScreeningSummaryResponse(
                candidate.getId(),
                candidate.getFullName(),
                skillBadgeService.getBadgesForUserId(candidateId),
                attempts.size(),
                bestTest,
                mocks.size(),
                bestMock
        );
    }

    // Clamps requested date range between 7 and 90 days.
    private int clampDays(int days) {
        return Math.min(Math.max(days, 7), 90);
    }

    // Returns numeric progression rank for hiring funnel calculation.
    private int stageRank(ApplicationStatus status) {
        if (status == null) return 1;
        return switch (status) {
            case APPLIED -> 1;
            case VIEWED -> 2;
            case SHORTLISTED -> 3;
            case INTERVIEW -> 4;
            case HIRED -> 5;
            case REJECTED -> 0;
        };
    }

    // Computes percentage of 6 core profile fields completed by a job seeker.
    private int computeProfileStrength(User user) {
        int filled = 0;
        if (notBlank(user.getFullName())) filled++;
        if (notBlank(user.getHeadline())) filled++;
        if (notBlank(user.getLocation())) filled++;
        if (notBlank(user.getPhone())) filled++;
        if (notBlank(user.getSkills())) filled++;
        if (notBlank(user.getResumeUrl())) filled++;
        return (int) Math.round((filled * 100.0) / 6.0);
    }

    private boolean notBlank(String s) {
        return s != null && !s.trim().isEmpty();
    }

    // Computes case-insensitive skill overlap percentage.
    private int computeMatch(String jobSkillsCsv, String userSkillsCsv) {
        if (jobSkillsCsv == null || jobSkillsCsv.isBlank()) return 100;
        Set<String> userSet = new HashSet<>();
        if (userSkillsCsv != null) {
            for (String s : userSkillsCsv.split(",")) {
                String c = s.trim().toLowerCase(Locale.ROOT);
                if (!c.isEmpty()) userSet.add(c);
            }
        }
        Set<String> jobSet = new HashSet<>();
        for (String s : jobSkillsCsv.split(",")) {
            String c = s.trim().toLowerCase(Locale.ROOT);
            if (!c.isEmpty()) jobSet.add(c);
        }
        if (jobSet.isEmpty()) return 100;
        long matched = jobSet.stream().filter(userSet::contains).count();
        return (int) Math.round((matched * 100.0) / jobSet.size());
    }

    private String shorten(String text, int maxLen) {
        if (text == null) return "";
        return text.length() <= maxLen ? text : text.substring(0, maxLen - 1) + "…";
    }

    // Builds an ordered two-pair or three-pair JSON-ready chart data point map.
    private Map<String, Object> mapOf(Object... kvs) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i + 1 < kvs.length; i += 2) {
            map.put(String.valueOf(kvs[i]), kvs[i + 1]);
        }
        return map;
    }
}
