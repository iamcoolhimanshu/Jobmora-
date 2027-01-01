package com.jobapp.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobapp.dto.QuestionPromptResponse;
import com.jobapp.dto.QuestionReviewResponse;
import com.jobapp.dto.SkillCertificateResponse;
import com.jobapp.dto.SkillTestCardResponse;
import com.jobapp.dto.SkillTestResultResponse;
import com.jobapp.dto.StartSkillTestRequest;
import com.jobapp.dto.StartSkillTestResponse;
import com.jobapp.dto.SubmitSkillTestRequest;
import com.jobapp.entity.Question;
import com.jobapp.entity.SkillCertificate;
import com.jobapp.entity.SkillLevel;
import com.jobapp.entity.SkillTest;
import com.jobapp.entity.TestAttempt;
import com.jobapp.entity.User;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.QuestionRepository;
import com.jobapp.repository.SkillCertificateRepository;
import com.jobapp.repository.SkillTestRepository;
import com.jobapp.repository.TestAttemptRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Handles candidate skill assessments: listing available tests, generating/storing MCQs, enforcing timers, and scoring.
 */
@Service
public class SkillTestService {

    private static final long TIMER_GRACE_SECONDS = 30L;

    private final SkillTestRepository skillTestRepository;
    private final QuestionRepository questionRepository;
    private final TestAttemptRepository testAttemptRepository;
    private final SkillCertificateRepository skillCertificateRepository;
    private final UserService userService;
    private final AiService aiService;
    private final SkillBadgeService skillBadgeService;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    // Injects repositories and helper services for skill test generation, scoring, badges, and certificates.
    public SkillTestService(
            SkillTestRepository skillTestRepository,
            QuestionRepository questionRepository,
            TestAttemptRepository testAttemptRepository,
            SkillCertificateRepository skillCertificateRepository,
            UserService userService,
            AiService aiService,
            SkillBadgeService skillBadgeService,
            NotificationService notificationService,
            ObjectMapper objectMapper
    ) {
        this.skillTestRepository = skillTestRepository;
        this.questionRepository = questionRepository;
        this.testAttemptRepository = testAttemptRepository;
        this.skillCertificateRepository = skillCertificateRepository;
        this.userService = userService;
        this.aiService = aiService;
        this.skillBadgeService = skillBadgeService;
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
    }

    // Returns assessment cards across BEGINNER, INTERMEDIATE, and ADVANCED tiers for each skill on the user's profile.
    @Transactional(readOnly = true)
    public List<SkillTestCardResponse> getTestsForMySkills(String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        List<String> profileSkills = parseOrderedSkills(seeker.getSkills());
        if (profileSkills.isEmpty()) {
            return List.of();
        }

        List<TestAttempt> userAttempts = testAttemptRepository.findByUserIdOrderByStartedAtDesc(seeker.getId());
        LocalDateTime now = LocalDateTime.now();
        List<SkillTestCardResponse> cards = new ArrayList<>();

        for (String skill : profileSkills) {
            for (SkillLevel level : SkillLevel.values()) {
                SkillTest existingTest = skillTestRepository.findBySkillIgnoreCaseAndLevel(skill, level).orElse(null);
                int duration = existingTest != null ? existingTest.getDurationMinutes() : defaultDurationFor(level);
                int passPct = existingTest != null ? existingTest.getPassPercent() : defaultPassPercentFor(level);
                int questionCount = existingTest != null
                        ? Math.max(10, (int) questionRepository.countBySkillTestId(existingTest.getId()))
                        : 10;

                Integer bestScore = null;
                boolean passed = false;
                Long activeAttemptId = null;

                if (existingTest != null) {
                    for (TestAttempt attempt : userAttempts) {
                        if (!attempt.getSkillTest().getId().equals(existingTest.getId())) {
                            continue;
                        }
                        if (attempt.getSubmittedAt() != null && attempt.getScorePercent() != null) {
                            if (bestScore == null || attempt.getScorePercent() > bestScore) {
                                bestScore = attempt.getScorePercent();
                            }
                            if (Boolean.TRUE.equals(attempt.getPassed())) {
                                passed = true;
                            }
                        } else if (attempt.getSubmittedAt() == null && activeAttemptId == null) {
                            LocalDateTime hardDeadline = attempt.getStartedAt().plusMinutes(duration);
                            if (now.isBefore(hardDeadline)) {
                                activeAttemptId = attempt.getId();
                            }
                        }
                    }
                }

                cards.add(new SkillTestCardResponse(
                        skill,
                        level,
                        duration,
                        passPct,
                        questionCount,
                        bestScore,
                        passed,
                        activeAttemptId
                ));
            }
        }

        return cards;
    }

    // Starts a skill test (generating and saving 10 MCQs if missing) while enforcing one active attempt per test.
    @Transactional
    public StartSkillTestResponse startSkillTest(StartSkillTestRequest request, String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        String cleanSkill = request.getSkill().trim();
        SkillLevel level = request.getLevel();

        // Find or create the SkillTest row for this skill + difficulty tier.
        SkillTest skillTest = skillTestRepository.findBySkillIgnoreCaseAndLevel(cleanSkill, level)
                .orElseGet(() -> {
                    SkillTest created = new SkillTest();
                    created.setSkill(cleanSkill);
                    created.setLevel(level);
                    created.setDurationMinutes(defaultDurationFor(level));
                    created.setPassPercent(defaultPassPercentFor(level));
                    return skillTestRepository.save(created);
                });

        // Generate and persist 10 MCQs via AiService if none are stored yet for this test.
        List<Question> questions = questionRepository.findBySkillTestIdOrderByIdAsc(skillTest.getId());
        if (questions.isEmpty()) {
            List<AiService.GeneratedMcq> generated = aiService.generateSkillQuestions(skillTest.getSkill(), level.name());
            List<Question> toSave = new ArrayList<>();
            for (AiService.GeneratedMcq item : generated) {
                Question q = new Question();
                q.setSkillTest(skillTest);
                q.setText(item.text());
                q.setOptionA(item.optionA());
                q.setOptionB(item.optionB());
                q.setOptionC(item.optionC());
                q.setOptionD(item.optionD());
                q.setCorrectOption(item.correctOption());
                q.setExplanation(item.explanation());
                toSave.add(q);
            }
            questions = questionRepository.saveAll(toSave);
        }

        // Enforce one active attempt per test: close stale timed-out attempts, or resume an in-window attempt.
        LocalDateTime now = LocalDateTime.now();
        List<TestAttempt> activeList = testAttemptRepository
                .findByUserIdAndSkillTestIdAndSubmittedAtIsNull(seeker.getId(), skillTest.getId());

        TestAttempt activeAttempt = null;
        boolean resumed = false;
        for (TestAttempt existing : activeList) {
            long elapsedSeconds = Duration.between(existing.getStartedAt(), now).getSeconds();
            long limitWithGrace = skillTest.getDurationMinutes() * 60L + TIMER_GRACE_SECONDS;
            if (elapsedSeconds > limitWithGrace) {
                existing.setSubmittedAt(now);
                existing.setScorePercent(0);
                existing.setPassed(false);
                existing.setAnswersJson("{}");
                testAttemptRepository.save(existing);
            } else if (activeAttempt == null) {
                activeAttempt = existing;
                resumed = true;
            }
        }

        if (activeAttempt == null) {
            TestAttempt createdAttempt = new TestAttempt();
            createdAttempt.setUser(seeker);
            createdAttempt.setSkillTest(skillTest);
            createdAttempt.setStartedAt(now);
            activeAttempt = testAttemptRepository.save(createdAttempt);
        }

        List<QuestionPromptResponse> safeQuestions = questions.stream()
                .map(q -> new QuestionPromptResponse(
                        q.getId(),
                        q.getText(),
                        q.getOptionA(),
                        q.getOptionB(),
                        q.getOptionC(),
                        q.getOptionD()
                ))
                .toList();

        return new StartSkillTestResponse(
                activeAttempt.getId(),
                skillTest.getId(),
                skillTest.getSkill(),
                skillTest.getLevel(),
                skillTest.getDurationMinutes(),
                skillTest.getPassPercent(),
                activeAttempt.getStartedAt(),
                activeAttempt.getStartedAt().plusMinutes(skillTest.getDurationMinutes()),
                resumed,
                safeQuestions
        );
    }

    // Scores a candidate's submitted answers server-side, enforces the timer + 30s grace period, and awards badges.
    @Transactional(noRollbackFor = ApiException.class)
    public SkillTestResultResponse submitAttempt(
            Long attemptId,
            SubmitSkillTestRequest request,
            String seekerEmail
    ) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        TestAttempt attempt = testAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Skill test attempt not found"));

        if (!attempt.getUser().getId().equals(seeker.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot submit another user's test attempt");
        }

        if (attempt.getSubmittedAt() != null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This skill test attempt has already been submitted");
        }

        SkillTest test = attempt.getSkillTest();
        LocalDateTime now = LocalDateTime.now();

        // Server-side timer check: reject submissions arriving after durationMinutes + 30 seconds grace.
        long elapsedSeconds = Duration.between(attempt.getStartedAt(), now).getSeconds();
        long maxAllowedSeconds = test.getDurationMinutes() * 60L + TIMER_GRACE_SECONDS;
        if (elapsedSeconds > maxAllowedSeconds) {
            attempt.setSubmittedAt(now);
            attempt.setScorePercent(0);
            attempt.setPassed(false);
            attempt.setAnswersJson("{}");
            testAttemptRepository.save(attempt);
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Time limit exceeded (including 30-second grace window). Submission rejected."
            );
        }

        Map<Long, String> submittedAnswers = (request != null && request.getAnswers() != null)
                ? request.getAnswers()
                : Map.of();

        List<Question> questions = questionRepository.findBySkillTestIdOrderByIdAsc(test.getId());
        if (questions.isEmpty()) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "No questions found for this skill test");
        }

        int correctCount = 0;
        List<QuestionReviewResponse> reviews = new ArrayList<>();
        List<String> weakTopics = new ArrayList<>();

        for (Question q : questions) {
            String rawChoice = submittedAnswers.get(q.getId());
            String selected = rawChoice != null ? rawChoice.trim().toUpperCase(Locale.ROOT) : null;
            boolean isCorrect = selected != null && selected.equalsIgnoreCase(q.getCorrectOption());
            if (isCorrect) {
                correctCount++;
            } else {
                weakTopics.add(extractTopicSummary(q.getText(), test.getSkill()));
            }

            reviews.add(new QuestionReviewResponse(
                    q.getId(),
                    q.getText(),
                    q.getOptionA(),
                    q.getOptionB(),
                    q.getOptionC(),
                    q.getOptionD(),
                    selected,
                    q.getCorrectOption(),
                    isCorrect,
                    q.getExplanation()
            ));
        }

        int scorePercent = (int) Math.round((correctCount * 100.0) / questions.size());
        boolean passed = scorePercent >= test.getPassPercent();

        attempt.setScorePercent(scorePercent);
        attempt.setPassed(passed);
        attempt.setSubmittedAt(now);
        try {
            attempt.setAnswersJson(objectMapper.writeValueAsString(submittedAnswers));
        } catch (Exception ex) {
            attempt.setAnswersJson("{}");
        }
        testAttemptRepository.save(attempt);

        // Automatically award or upgrade a Verified Skill Badge when the candidate passes.
        boolean badgeAwarded = false;
        if (passed) {
            badgeAwarded = skillBadgeService.awardOrUpgradeBadge(seeker, test.getSkill(), test.getLevel(), scorePercent);
        }

        // Issue a HackerRank-style shareable Skill Certificate when the candidate achieves a perfect 100% score.
        String certificateCode = null;
        if (scorePercent == 100) {
            SkillCertificate cert = issueCertificateIfMissing(seeker, test, attempt, now);
            certificateCode = cert.getCertificateCode();
        }

        // Deduplicate weak topic labels and limit to 5 concise focus areas.
        List<String> distinctWeakTopics = weakTopics.stream().distinct().limit(5).toList();

        return new SkillTestResultResponse(
                attempt.getId(),
                test.getId(),
                test.getSkill(),
                test.getLevel(),
                test.getDurationMinutes(),
                test.getPassPercent(),
                scorePercent,
                passed,
                questions.size(),
                correctCount,
                attempt.getStartedAt(),
                attempt.getStartedAt().plusMinutes(test.getDurationMinutes()),
                attempt.getSubmittedAt(),
                badgeAwarded,
                certificateCode,
                distinctWeakTopics,
                reviews,
                null
        );
    }

    // Retrieves a single attempt: returns safe prompts if still active, or full review with explanations if submitted.
    @Transactional(readOnly = true)
    public SkillTestResultResponse getAttemptDetail(Long attemptId, String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        TestAttempt attempt = testAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Skill test attempt not found"));

        if (!attempt.getUser().getId().equals(seeker.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot view another user's test attempt");
        }

        SkillTest test = attempt.getSkillTest();
        List<Question> questions = questionRepository.findBySkillTestIdOrderByIdAsc(test.getId());

        if (attempt.getSubmittedAt() == null) {
            List<QuestionPromptResponse> prompts = questions.stream()
                    .map(q -> new QuestionPromptResponse(
                            q.getId(), q.getText(), q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD()
                    ))
                    .toList();

            return new SkillTestResultResponse(
                    attempt.getId(),
                    test.getId(),
                    test.getSkill(),
                    test.getLevel(),
                    test.getDurationMinutes(),
                    test.getPassPercent(),
                    null,
                    null,
                    questions.size(),
                    0,
                    attempt.getStartedAt(),
                    attempt.getStartedAt().plusMinutes(test.getDurationMinutes()),
                    null,
                    false,
                    null,
                    List.of(),
                    List.of(),
                    prompts
            );
        }

        Map<Long, String> savedAnswers = parseSavedAnswers(attempt.getAnswersJson());
        int correctCount = 0;
        List<QuestionReviewResponse> reviews = new ArrayList<>();
        List<String> weakTopics = new ArrayList<>();

        for (Question q : questions) {
            String selected = savedAnswers.get(q.getId());
            boolean isCorrect = selected != null && selected.equalsIgnoreCase(q.getCorrectOption());
            if (isCorrect) {
                correctCount++;
            } else {
                weakTopics.add(extractTopicSummary(q.getText(), test.getSkill()));
            }
            reviews.add(new QuestionReviewResponse(
                    q.getId(),
                    q.getText(),
                    q.getOptionA(),
                    q.getOptionB(),
                    q.getOptionC(),
                    q.getOptionD(),
                    selected,
                    q.getCorrectOption(),
                    isCorrect,
                    q.getExplanation()
            ));
        }

        String certCode = skillCertificateRepository.findByAttemptId(attempt.getId())
                .map(SkillCertificate::getCertificateCode)
                .orElse(null);

        return new SkillTestResultResponse(
                attempt.getId(),
                test.getId(),
                test.getSkill(),
                test.getLevel(),
                test.getDurationMinutes(),
                test.getPassPercent(),
                attempt.getScorePercent(),
                attempt.getPassed(),
                questions.size(),
                correctCount,
                attempt.getStartedAt(),
                attempt.getStartedAt().plusMinutes(test.getDurationMinutes()),
                attempt.getSubmittedAt(),
                Boolean.TRUE.equals(attempt.getPassed()),
                certCode,
                weakTopics.stream().distinct().limit(5).toList(),
                reviews,
                null
        );
    }

    // Lists the logged-in job seeker's test attempt history, newest first.
    @Transactional(readOnly = true)
    public List<SkillTestResultResponse> getMyAttempts(String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        return testAttemptRepository.findByUserIdOrderByStartedAtDesc(seeker.getId())
                .stream()
                .map(attempt -> {
                    SkillTest test = attempt.getSkillTest();
                    int total = (int) questionRepository.countBySkillTestId(test.getId());
                    int correct = attempt.getScorePercent() != null
                            ? (int) Math.round((attempt.getScorePercent() * total) / 100.0)
                            : 0;
                    String certCode = skillCertificateRepository.findByAttemptId(attempt.getId())
                            .map(SkillCertificate::getCertificateCode)
                            .orElse(null);
                    return new SkillTestResultResponse(
                            attempt.getId(),
                            test.getId(),
                            test.getSkill(),
                            test.getLevel(),
                            test.getDurationMinutes(),
                            test.getPassPercent(),
                            attempt.getScorePercent(),
                            attempt.getPassed(),
                            total,
                            correct,
                            attempt.getStartedAt(),
                            attempt.getStartedAt().plusMinutes(test.getDurationMinutes()),
                            attempt.getSubmittedAt(),
                            Boolean.TRUE.equals(attempt.getPassed()),
                            certCode,
                            List.of(),
                            List.of(),
                            null
                    );
                })
                .toList();
    }

    // Lists all official HackerRank-style certificates earned by the logged-in job seeker.
    @Transactional(readOnly = true)
    public List<SkillCertificateResponse> getMyCertificates(String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        return skillCertificateRepository.findByUserIdOrderByIssuedAtDesc(seeker.getId())
                .stream()
                .map(this::toCertificateResponse)
                .toList();
    }

    // Publicly verifies a certificate by its unique code for shareable HackerRank-style links.
    @Transactional(readOnly = true)
    public SkillCertificateResponse verifyCertificateByCode(String certificateCode) {
        SkillCertificate cert = skillCertificateRepository.findByCertificateCode(certificateCode.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Certificate not found or invalid code"));
        return toCertificateResponse(cert);
    }

    // Creates and saves a unique SkillCertificate for a 100%-score attempt and notifies the candidate.
    private SkillCertificate issueCertificateIfMissing(
            User seeker,
            SkillTest test,
            TestAttempt attempt,
            LocalDateTime issuedAt
    ) {
        return skillCertificateRepository.findByAttemptId(attempt.getId()).orElseGet(() -> {
            String code = "JM-CERT-" + issuedAt.getYear() + "-"
                    + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
            SkillCertificate cert = new SkillCertificate();
            cert.setCertificateCode(code);
            cert.setUser(seeker);
            cert.setSkillTest(test);
            cert.setAttempt(attempt);
            cert.setSkill(test.getSkill());
            cert.setLevel(test.getLevel());
            cert.setScorePercent(100);
            cert.setIssuedAt(issuedAt);
            cert.setExpiresAt(issuedAt.plusMonths(12));
            SkillCertificate saved = skillCertificateRepository.save(cert);

            notificationService.createNotification(
                    seeker,
                    "Perfect 100%! You unlocked a Verified Jobmora Certificate in "
                            + test.getSkill() + " (" + code + ")."
            );
            return saved;
        });
    }

    // Maps a SkillCertificate entity to its public SkillCertificateResponse DTO.
    private SkillCertificateResponse toCertificateResponse(SkillCertificate cert) {
        boolean isValid = cert.getExpiresAt() != null && cert.getExpiresAt().isAfter(LocalDateTime.now());
        return new SkillCertificateResponse(
                cert.getId(),
                cert.getCertificateCode(),
                cert.getAttempt().getId(),
                cert.getUser().getFullName(),
                cert.getUser().getHeadline(),
                cert.getSkill(),
                cert.getLevel(),
                cert.getScorePercent(),
                cert.getIssuedAt(),
                cert.getExpiresAt(),
                isValid
        );
    }

    // Returns default duration in minutes for each assessment tier.
    private int defaultDurationFor(SkillLevel level) {
        return switch (level) {
            case BEGINNER -> 12;
            case INTERMEDIATE -> 15;
            case ADVANCED -> 20;
        };
    }

    // Returns default passing threshold percentage for each assessment tier.
    private int defaultPassPercentFor(SkillLevel level) {
        return switch (level) {
            case BEGINNER -> 65;
            case INTERMEDIATE -> 70;
            case ADVANCED -> 75;
        };
    }

    // Parses comma-separated profile skills while preserving user display casing and removing duplicates.
    private List<String> parseOrderedSkills(String skillsCsv) {
        if (skillsCsv == null || skillsCsv.isBlank()) {
            return List.of();
        }
        Set<String> seenLower = new LinkedHashSet<>();
        List<String> result = new ArrayList<>();
        for (String part : skillsCsv.split(",")) {
            String trimmed = part.trim();
            if (!trimmed.isEmpty() && seenLower.add(trimmed.toLowerCase(Locale.ROOT))) {
                result.add(trimmed);
            }
        }
        return result;
    }

    // Deserializes stored answers JSON back into a questionId -> option map.
    private Map<Long, String> parseSavedAnswers(String json) {
        if (json == null || json.isBlank()) {
            return Map.of();
        }
        try {
            Map<String, String> raw = objectMapper.readValue(json, new TypeReference<>() {});
            Map<Long, String> parsed = new HashMap<>();
            for (Map.Entry<String, String> entry : raw.entrySet()) {
                parsed.put(Long.parseLong(entry.getKey()), entry.getValue());
            }
            return parsed;
        } catch (Exception ex) {
            return Map.of();
        }
    }

    // Builds a concise weak-topic label from a missed question prompt for study recommendations.
    private String extractTopicSummary(String questionText, String skill) {
        if (questionText == null || questionText.isBlank()) {
            return skill + " Core Concepts";
        }
        String cleaned = questionText.replaceFirst("^\\[[A-Z]+]\\s*", "").trim();
        if (cleaned.length() <= 68) {
            return cleaned;
        }
        return cleaned.substring(0, 65).trim() + "...";
    }
}
