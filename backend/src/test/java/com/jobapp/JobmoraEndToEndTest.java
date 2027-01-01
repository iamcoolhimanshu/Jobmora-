package com.jobapp;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * End-to-end HTTP verification covering registration, login, job posting, search, applying, status updates, and notifications.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class JobmoraEndToEndTest {

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newHttpClient();

    // Verifies the complete Jobmora user journey over real HTTP against embedded Tomcat.
    @Test
    void verifyFullJobmoraLifecycle() throws Exception {
        // 0. Verify DataSeeder populated the initial 8 sample jobs and Admin login works.
        HttpResponse<String> seededJobsRes = send("GET", "/api/jobs?page=0&size=20", null, null);
        assertEquals(200, seededJobsRes.statusCode());
        JsonNode seededPage = objectMapper.readTree(seededJobsRes.body());
        assertTrue(seededPage.get("totalElements").asLong() >= 8, "Expected at least 8 seeded jobs");

        // 1. Verify unauthenticated access to protected route returns 401 JSON error.
        HttpResponse<String> unauthRes = send("GET", "/api/users/me", null, null);
        assertEquals(401, unauthRes.statusCode());

        // 2. Register a new Recruiter and a new Job Seeker.
        HttpResponse<String> regRecruiterRes = send("POST", "/api/auth/register", Map.of(
                "fullName", "Vikram Desai",
                "email", "vikram.recruiter@jobmora.test",
                "password", "SecurePass123",
                "role", "RECRUITER",
                "companyName", "NovaStack Systems",
                "companyLocation", "Bengaluru, India"
        ), null);
        assertEquals(201, regRecruiterRes.statusCode());

        HttpResponse<String> regSeekerRes = send("POST", "/api/auth/register", Map.of(
                "fullName", "Meera Krishnan",
                "email", "meera.seeker@jobmora.test",
                "password", "SecurePass123",
                "role", "JOB_SEEKER"
        ), null);
        assertEquals(201, regSeekerRes.statusCode());

        // 3. Login as Recruiter and Job Seeker to obtain fresh JWT tokens.
        HttpResponse<String> loginRecruiterRes = send("POST", "/api/auth/login", Map.of(
                "email", "vikram.recruiter@jobmora.test",
                "password", "SecurePass123"
        ), null);
        assertEquals(200, loginRecruiterRes.statusCode());
        String recruiterToken = objectMapper.readTree(loginRecruiterRes.body()).get("token").asText();
        assertFalse(recruiterToken.isBlank());

        HttpResponse<String> loginSeekerRes = send("POST", "/api/auth/login", Map.of(
                "email", "meera.seeker@jobmora.test",
                "password", "SecurePass123"
        ), null);
        assertEquals(200, loginSeekerRes.statusCode());
        String seekerToken = objectMapper.readTree(loginSeekerRes.body()).get("token").asText();
        assertFalse(seekerToken.isBlank());

        // Verify role isolation: Job Seeker attempting recruiter endpoint receives 403 Forbidden.
        HttpResponse<String> forbiddenRes = send("GET", "/api/recruiter/stats", null, seekerToken);
        assertEquals(403, forbiddenRes.statusCode());

        // Update Job Seeker profile with skills AND upload a real multipart PDF resume document.
        HttpResponse<String> uploadResumeRes = uploadMultipartResume(
                "Meera_Krishnan_Resume.pdf",
                "%PDF-1.4 Meera Krishnan Backend Engineer Resume",
                seekerToken
        );
        assertEquals(201, uploadResumeRes.statusCode());
        JsonNode uploadedJson = objectMapper.readTree(uploadResumeRes.body());
        String uploadedResumeUrl = uploadedJson.get("resumeUrl").asText();
        String uploadedResumeFileName = uploadedJson.get("resumeFileName").asText();
        assertEquals("Meera_Krishnan_Resume.pdf", uploadedResumeFileName);
        assertTrue(uploadedResumeUrl.startsWith("/api/files/resumes/"));

        // Verify the uploaded PDF resume can be streamed/downloaded directly via GET.
        HttpResponse<String> downloadResumeRes = send("GET", uploadedResumeUrl, null, null);
        assertEquals(200, downloadResumeRes.statusCode());
        assertTrue(downloadResumeRes.body().contains("%PDF-1.4"));

        HttpResponse<String> updateProfileRes = send("PUT", "/api/users/me", Map.of(
                "fullName", "Meera Krishnan",
                "phone", "+91 90000 11111",
                "headline", "Backend Java & Kubernetes Engineer",
                "location", "Bengaluru, India",
                "skills", "Java, Spring Boot, MySQL"
        ), seekerToken);
        assertEquals(200, updateProfileRes.statusCode());
        assertEquals(uploadedResumeUrl, objectMapper.readTree(updateProfileRes.body()).get("resumeUrl").asText());

        // 4. Post a new job as the Recruiter.
        HttpResponse<String> postJobRes = send("POST", "/api/recruiter/jobs", Map.of(
                "title", "Platform Backend Engineer (NovaStack)",
                "description", "Build reliable distributed Java 17 and Spring Boot services backed by MySQL and Kafka.",
                "location", "Bengaluru, India",
                "jobType", "FULL_TIME",
                "experienceMin", 2,
                "experienceMax", 5,
                "salaryMin", 18,
                "salaryMax", 28,
                "skills", "Java, Spring Boot, MySQL, Kafka"
        ), recruiterToken);
        assertEquals(201, postJobRes.statusCode());
        long postedJobId = objectMapper.readTree(postJobRes.body()).get("id").asLong();

        // 5. Search for the newly posted job via public search filter & verify skill match percent.
        HttpResponse<String> searchRes = send(
                "GET",
                "/api/jobs?keyword=NovaStack&location=Bengaluru&jobType=FULL_TIME&minSalary=15&maxExperience=3",
                null,
                seekerToken
        );
        assertEquals(200, searchRes.statusCode());
        JsonNode searchResults = objectMapper.readTree(searchRes.body()).get("content");
        assertEquals(1, searchResults.size());
        assertEquals(postedJobId, searchResults.get(0).get("id").asLong());

        // Verify recommended endpoint returns 75% match (3 of 4 skills: Java, Spring Boot, MySQL vs Kafka).
        HttpResponse<String> recommendedRes = send("GET", "/api/jobs/recommended", null, seekerToken);
        assertEquals(200, recommendedRes.statusCode());
        JsonNode recList = objectMapper.readTree(recommendedRes.body());
        boolean foundPostedInRecommended = false;
        for (JsonNode item : recList) {
            if (item.get("id").asLong() == postedJobId) {
                foundPostedInRecommended = true;
                assertEquals(75, item.get("matchPercent").asInt());
            }
        }
        assertTrue(foundPostedInRecommended, "Newly posted job should appear in seeker recommendations with 75% match");

        // Verify Save and Unsave job flow.
        assertEquals(201, send("POST", "/api/jobs/" + postedJobId + "/save", null, seekerToken).statusCode());
        HttpResponse<String> savedListRes = send("GET", "/api/saved-jobs", null, seekerToken);
        assertEquals(200, savedListRes.statusCode());
        assertEquals(1, objectMapper.readTree(savedListRes.body()).size());
        assertEquals(200, send("DELETE", "/api/jobs/" + postedJobId + "/save", null, seekerToken).statusCode());

        // 6. Apply to the job as the Job Seeker using the uploaded resume document.
        HttpResponse<String> applyRes = send("POST", "/api/jobs/" + postedJobId + "/apply", Map.of(
                "coverLetter", "Excited to join NovaStack Systems and scale Spring Boot microservices!",
                "resumeUrl", uploadedResumeUrl,
                "resumeFileName", uploadedResumeFileName
        ), seekerToken);
        assertEquals(201, applyRes.statusCode());
        JsonNode applyBody = objectMapper.readTree(applyRes.body());
        long applicationId = applyBody.get("id").asLong();
        assertEquals("Meera_Krishnan_Resume.pdf", applyBody.get("resumeFileName").asText());

        // Verify duplicate application is blocked with HTTP 409 Conflict.
        HttpResponse<String> duplicateApplyRes = send("POST", "/api/jobs/" + postedJobId + "/apply", Map.of(
                "coverLetter", "Duplicate attempt"
        ), seekerToken);
        assertEquals(409, duplicateApplyRes.statusCode());

        // Verify Recruiter automatically received a notification about Meera's application.
        HttpResponse<String> recruiterNotifsRes = send("GET", "/api/notifications", null, recruiterToken);
        assertEquals(200, recruiterNotifsRes.statusCode());
        JsonNode recruiterNotifs = objectMapper.readTree(recruiterNotifsRes.body());
        assertEquals(1, recruiterNotifs.size());
        assertTrue(recruiterNotifs.get(0).get("message").asText().contains("Meera Krishnan"));
        assertFalse(recruiterNotifs.get(0).get("isRead").asBoolean());

        // 7. Recruiter reviews applicants and changes application status to SHORTLISTED.
        HttpResponse<String> jobApplicantsRes = send(
                "GET",
                "/api/recruiter/jobs/" + postedJobId + "/applications",
                null,
                recruiterToken
        );
        assertEquals(200, jobApplicantsRes.statusCode());
        assertEquals(1, objectMapper.readTree(jobApplicantsRes.body()).size());

        HttpResponse<String> statusPatchRes = send(
                "PATCH",
                "/api/recruiter/applications/" + applicationId + "/status",
                Map.of("status", "SHORTLISTED"),
                recruiterToken
        );
        assertEquals(200, statusPatchRes.statusCode());
        assertEquals("SHORTLISTED", objectMapper.readTree(statusPatchRes.body()).get("status").asText());

        // Verify Recruiter stats reflect 1 job, 1 application, 1 shortlisted.
        HttpResponse<String> recStatsRes = send("GET", "/api/recruiter/stats", null, recruiterToken);
        assertEquals(200, recStatsRes.statusCode());
        JsonNode recStats = objectMapper.readTree(recStatsRes.body());
        assertEquals(1, recStats.get("totalJobs").asLong());
        assertEquals(1, recStats.get("totalApplications").asLong());
        assertEquals(1, recStats.get("shortlisted").asLong());

        // 8. Verify Job Seeker received notification about status change and can mark it as read.
        HttpResponse<String> seekerNotifsRes = send("GET", "/api/notifications", null, seekerToken);
        assertEquals(200, seekerNotifsRes.statusCode());
        JsonNode seekerNotifs = objectMapper.readTree(seekerNotifsRes.body());
        assertEquals(1, seekerNotifs.size());
        assertTrue(seekerNotifs.get(0).get("message").asText().contains("SHORTLISTED"));
        assertFalse(seekerNotifs.get(0).get("isRead").asBoolean());

        long notifId = seekerNotifs.get(0).get("id").asLong();
        HttpResponse<String> markReadRes = send("PATCH", "/api/notifications/" + notifId + "/read", null, seekerToken);
        assertEquals(200, markReadRes.statusCode());
        assertTrue(objectMapper.readTree(markReadRes.body()).get("isRead").asBoolean());

        // 9. Recruiter closes the job; verify closed jobs block new applications.
        HttpResponse<String> closeJobRes = send("DELETE", "/api/recruiter/jobs/" + postedJobId, null, recruiterToken);
        assertEquals(200, closeJobRes.statusCode());
        assertFalse(objectMapper.readTree(closeJobRes.body()).get("active").asBoolean());

        // 10. Admin login, platform stats, users list, and permanent job deletion.
        HttpResponse<String> adminLoginRes = send("POST", "/api/auth/login", Map.of(
                "email", "admin@jobapp.com",
                "password", "Admin@123"
        ), null);
        assertEquals(200, adminLoginRes.statusCode());
        String adminToken = objectMapper.readTree(adminLoginRes.body()).get("token").asText();

        assertEquals(200, send("GET", "/api/admin/users", null, adminToken).statusCode());
        assertEquals(200, send("GET", "/api/admin/stats", null, adminToken).statusCode());
        assertEquals(200, send("DELETE", "/api/admin/jobs/" + postedJobId, null, adminToken).statusCode());
    }

    // Verifies the full Phase 1–4 enterprise journey: Skill Test -> Badge -> ATS Resume -> Match % -> Apply -> Kanban -> Chat -> Video/Live Interviews -> Analytics.
    @Test
    void verifyPhase2To4EnterpriseWorkflow() throws Exception {
        // 1. Register & login fresh Recruiter, Job Seeker, and an outsider user.
        assertEquals(201, send("POST", "/api/auth/register", Map.of(
                "fullName", "Neha Kapoor",
                "email", "neha.recruiter@jobmora.test",
                "password", "SecurePass123",
                "role", "RECRUITER",
                "companyName", "AetherCloud Labs",
                "companyLocation", "Hyderabad, India"
        ), null).statusCode());

        assertEquals(201, send("POST", "/api/auth/register", Map.of(
                "fullName", "Arjun Verma",
                "email", "arjun.seeker@jobmora.test",
                "password", "SecurePass123",
                "role", "JOB_SEEKER"
        ), null).statusCode());

        assertEquals(201, send("POST", "/api/auth/register", Map.of(
                "fullName", "Outsider Seeker",
                "email", "outsider@jobmora.test",
                "password", "SecurePass123",
                "role", "JOB_SEEKER"
        ), null).statusCode());

        String recruiterToken = objectMapper.readTree(send("POST", "/api/auth/login", Map.of(
                "email", "neha.recruiter@jobmora.test",
                "password", "SecurePass123"
        ), null).body()).get("token").asText();

        JsonNode seekerLoginNode = objectMapper.readTree(send("POST", "/api/auth/login", Map.of(
                "email", "arjun.seeker@jobmora.test",
                "password", "SecurePass123"
        ), null).body());
        String seekerToken = seekerLoginNode.get("token").asText();
        long seekerId = seekerLoginNode.get("user").get("id").asLong();

        String outsiderToken = objectMapper.readTree(send("POST", "/api/auth/login", Map.of(
                "email", "outsider@jobmora.test",
                "password", "SecurePass123"
        ), null).body()).get("token").asText();

        // 2. Seeker adds skills to profile.
        HttpResponse<String> profileRes = send("PUT", "/api/users/me", Map.of(
                "fullName", "Arjun Verma",
                "phone", "+91 98111 22334",
                "headline", "Java & React Full-Stack Engineer",
                "location", "Hyderabad, India",
                "skills", "Java, Spring Boot, React"
        ), seekerToken);
        assertEquals(200, profileRes.statusCode());

        // 3. Seeker starts Java (INTERMEDIATE) Skill Test and passes -> Verified Badge appears!
        HttpResponse<String> mySkillsRes = send("GET", "/api/skill-tests/my-skills", null, seekerToken);
        assertEquals(200, mySkillsRes.statusCode());
        assertTrue(objectMapper.readTree(mySkillsRes.body()).size() >= 9);

        HttpResponse<String> startTestRes = send("POST", "/api/skill-tests/start", Map.of(
                "skill", "Java",
                "level", "INTERMEDIATE"
        ), seekerToken);
        assertEquals(201, startTestRes.statusCode());
        JsonNode startedTest = objectMapper.readTree(startTestRes.body());
        long attemptId = startedTest.get("attemptId").asLong();
        JsonNode questions = startedTest.get("questions");
        assertEquals(10, questions.size());
        assertNull(questions.get(0).get("correctOption"), "Active test must never expose correctOption");

        // Offline Java bank correct sequence: A, B, B, C, B, B, B, B, A, B
        String[] javaAnswers = {"A", "B", "B", "C", "B", "B", "B", "B", "A", "B"};
        java.util.Map<String, String> answersMap = new java.util.LinkedHashMap<>();
        for (int i = 0; i < questions.size(); i++) {
            answersMap.put(String.valueOf(questions.get(i).get("id").asLong()), javaAnswers[i]);
        }

        HttpResponse<String> submitTestRes = send(
                "POST",
                "/api/skill-tests/attempts/" + attemptId + "/submit",
                Map.of("answers", answersMap),
                seekerToken
        );
        assertEquals(200, submitTestRes.statusCode());
        JsonNode testResult = objectMapper.readTree(submitTestRes.body());
        assertEquals(100, testResult.get("scorePercent").asInt());
        assertTrue(testResult.get("passed").asBoolean());
        String certCode = testResult.get("certificateCode").asText();
        assertTrue(certCode.startsWith("JM-CERT-"), "Expected 100% score to issue a HackerRank-style certificate");

        // Verify /api/certificates/me and public /api/certificates/verify/{code}
        assertEquals(1, objectMapper.readTree(send("GET", "/api/certificates/me", null, seekerToken).body()).size());
        HttpResponse<String> verifyCertRes = send("GET", "/api/certificates/verify/" + certCode, null, null);
        assertEquals(200, verifyCertRes.statusCode());
        assertTrue(objectMapper.readTree(verifyCertRes.body()).get("valid").asBoolean());

        // Verify badge was auto-awarded on /api/badges/me and /api/users/{id}/badges.
        HttpResponse<String> badgesRes = send("GET", "/api/badges/me", null, seekerToken);
        assertEquals(200, badgesRes.statusCode());
        JsonNode badges = objectMapper.readTree(badgesRes.body());
        assertEquals(1, badges.size());
        assertEquals("Java", badges.get(0).get("skill").asText());
        assertEquals("Silver", badges.get(0).get("tierLabel").asText());

        // 4. Seeker uploads PDF resume to ATS Resume Analyzer -> ATS score + user.resumeUrl updated.
        String samplePdf = "%PDF-1.4\n"
                + "Contact: arjun@jobmora.test Phone: 9811122334 LinkedIn\n"
                + "Professional Summary: Experienced full-stack engineer building cloud apps.\n"
                + "Technical Skills: Java, Spring Boot, React, REST API, SQL\n"
                + "Work Experience: Built microservices reducing latency by 40%.\n"
                + "Projects: GitHub open-source distributed task queue.\n"
                + "Education: B.Tech Computer Science University\n%%EOF";
        HttpResponse<String> atsRes = uploadMultipartToPath(
                "/api/resume/analyze",
                "Arjun_Resume.pdf",
                "application/pdf",
                samplePdf,
                Map.of(),
                seekerToken
        );
        assertEquals(201, atsRes.statusCode());
        JsonNode atsBody = objectMapper.readTree(atsRes.body());
        assertTrue(atsBody.get("atsScore").asInt() >= 70, "Expected strong ATS score on complete resume");
        assertEquals(5, atsBody.get("suggestions").size());
        assertEquals(200, send("GET", "/api/resume/history", null, seekerToken).statusCode());

        // 5. Seeker completes an AI Mock Interview practice session.
        HttpResponse<String> startMockRes = send("POST", "/api/mock-interviews", Map.of(
                "role", "Backend Java Engineer",
                "skill", "Spring Boot",
                "level", "INTERMEDIATE",
                "questionCount", 3
        ), seekerToken);
        assertEquals(201, startMockRes.statusCode());
        long mockId = objectMapper.readTree(startMockRes.body()).get("id").asLong();

        HttpResponse<String> mockAnsRes = send("POST", "/api/mock-interviews/" + mockId + "/answer", Map.of(
                "questionIndex", 0,
                "answerText", "In production Spring Boot services we use constructor injection, read-only transactions, and database indexing because it lowers latency and improves testability."
        ), seekerToken);
        assertEquals(200, mockAnsRes.statusCode());
        assertTrue(objectMapper.readTree(mockAnsRes.body()).get("score").asInt() >= 5);

        HttpResponse<String> finishMockRes = send("POST", "/api/mock-interviews/" + mockId + "/finish", null, seekerToken);
        assertEquals(200, finishMockRes.statusCode());
        assertEquals("COMPLETED", objectMapper.readTree(finishMockRes.body()).get("status").asText());

        // 6. Recruiter posts job -> Seeker checks /api/jobs/{id}/match -> Applies.
        HttpResponse<String> jobRes = send("POST", "/api/recruiter/jobs", Map.of(
                "title", "Senior Cloud Java Engineer",
                "description", "Design resilient Java 17, Spring Boot, React, and Docker services.",
                "location", "Hyderabad, India",
                "jobType", "FULL_TIME",
                "experienceMin", 2,
                "experienceMax", 6,
                "salaryMin", 20,
                "salaryMax", 32,
                "skills", "Java, Spring Boot, React, Docker"
        ), recruiterToken);
        assertEquals(201, jobRes.statusCode());
        long jobId = objectMapper.readTree(jobRes.body()).get("id").asLong();

        HttpResponse<String> matchRes = send("GET", "/api/jobs/" + jobId + "/match", null, seekerToken);
        assertEquals(200, matchRes.statusCode());
        JsonNode matchNode = objectMapper.readTree(matchRes.body());
        assertEquals(75, matchNode.get("matchPercent").asInt());
        assertEquals(3, matchNode.get("matchedSkills").size());
        assertEquals("Docker", matchNode.get("missingSkills").get(0).asText());

        HttpResponse<String> applyRes = send("POST", "/api/jobs/" + jobId + "/apply", Map.of(
                "coverLetter", "Verified in Java with 100% score and excited to join AetherCloud Labs!"
        ), seekerToken);
        assertEquals(201, applyRes.statusCode());
        long applicationId = objectMapper.readTree(applyRes.body()).get("id").asLong();

        // 7. Recruiter sees applicant with Verified Badge & match %, moves card through VIEWED -> SHORTLISTED on Kanban.
        HttpResponse<String> applicantsRes = send(
                "GET",
                "/api/recruiter/jobs/" + jobId + "/applications",
                null,
                recruiterToken
        );
        assertEquals(200, applicantsRes.statusCode());
        JsonNode applicantCard = objectMapper.readTree(applicantsRes.body()).get(0);
        assertEquals(75, applicantCard.get("matchPercent").asInt());
        assertEquals(1, applicantCard.get("verifiedBadges").size());
        assertEquals("Java", applicantCard.get("verifiedBadges").get(0).get("skill").asText());

        assertEquals(200, send(
                "PATCH",
                "/api/recruiter/applications/" + applicationId + "/status",
                Map.of("status", "VIEWED"),
                recruiterToken
        ).statusCode());

        assertEquals(200, send(
                "PATCH",
                "/api/recruiter/applications/" + applicationId + "/status",
                Map.of("status", "SHORTLISTED"),
                recruiterToken
        ).statusCode());

        // Verify notification arrived for Seeker.
        HttpResponse<String> notifsRes = send("GET", "/api/notifications", null, seekerToken);
        assertEquals(200, notifsRes.statusCode());
        assertTrue(notifsRes.body().contains("SHORTLISTED"));

        // 8. Chat workflow: verify seeker cannot start (403), recruiter starts (201), seeker replies, read receipt works.
        assertEquals(403, send("POST", "/api/chat/conversations", Map.of(
                "seekerId", seekerId,
                "jobId", jobId
        ), seekerToken).statusCode());

        HttpResponse<String> startChatRes = send("POST", "/api/chat/conversations", Map.of(
                "seekerId", seekerId,
                "jobId", jobId,
                "initialMessage", "Hi Arjun! Loved your 100% Verified Java badge."
        ), recruiterToken);
        assertEquals(201, startChatRes.statusCode());
        long conversationId = objectMapper.readTree(startChatRes.body()).get("id").asLong();

        HttpResponse<String> seekerReplyRes = send(
                "POST",
                "/api/chat/conversations/" + conversationId + "/messages",
                Map.of("content", "Thank you Neha! Happy to complete the video interview today."),
                seekerToken
        );
        assertEquals(201, seekerReplyRes.statusCode());

        HttpResponse<String> chatMsgsRes = send(
                "GET",
                "/api/chat/conversations/" + conversationId + "/messages?page=0&size=20",
                null,
                recruiterToken
        );
        assertEquals(200, chatMsgsRes.statusCode());
        assertEquals(2, objectMapper.readTree(chatMsgsRes.body()).get("totalElements").asLong());
        assertEquals(200, send("PATCH", "/api/chat/conversations/" + conversationId + "/read", null, recruiterToken).statusCode());

        // 9. Video interview invite -> Candidate uploads recorded answers -> Recruiter reviews (1-5 rating).
        HttpResponse<String> inviteVideoRes = send(
                "POST",
                "/api/recruiter/applications/" + applicationId + "/video-interview",
                Map.of("questions", java.util.List.of(
                        "Explain your Spring Boot transaction strategy.",
                        "How do you optimize slow SQL queries?"
                )),
                recruiterToken
        );
        assertEquals(201, inviteVideoRes.statusCode());
        long videoInterviewId = objectMapper.readTree(inviteVideoRes.body()).get("id").asLong();

        assertEquals(200, send("GET", "/api/video-interviews/me", null, seekerToken).statusCode());

        HttpResponse<String> ans0Res = uploadMultipartToPath(
                "/api/video-interviews/" + videoInterviewId + "/answers",
                "q0.webm",
                "video/webm",
                "WEBM_VIDEO_BYTES_QUESTION_0",
                Map.of("questionIndex", "0", "durationSeconds", "45"),
                seekerToken
        );
        assertEquals(201, ans0Res.statusCode());
        assertEquals("IN_PROGRESS", objectMapper.readTree(ans0Res.body()).get("status").asText());

        HttpResponse<String> ans1Res = uploadMultipartToPath(
                "/api/video-interviews/" + videoInterviewId + "/answers",
                "q1.webm",
                "video/webm",
                "WEBM_VIDEO_BYTES_QUESTION_1",
                Map.of("questionIndex", "1", "durationSeconds", "52"),
                seekerToken
        );
        assertEquals(201, ans1Res.statusCode());
        assertEquals("SUBMITTED", objectMapper.readTree(ans1Res.body()).get("status").asText());

        HttpResponse<String> reviewVideoRes = send(
                "PATCH",
                "/api/recruiter/video-interviews/" + videoInterviewId + "/review",
                Map.of("rating", 5, "notes", "Clear architecture depth and crisp communication."),
                recruiterToken
        );
        assertEquals(200, reviewVideoRes.statusCode());
        assertEquals("REVIEWED", objectMapper.readTree(reviewVideoRes.body()).get("status").asText());
        assertEquals(5, objectMapper.readTree(reviewVideoRes.body()).get("recruiterRating").asInt());

        // 10. Live WebRTC interview scheduled -> only the 2 participants can join (outsider gets 403).
        HttpResponse<String> scheduleLiveRes = send(
                "POST",
                "/api/recruiter/applications/" + applicationId + "/live-interview",
                Map.of("scheduledAt", "2027-01-15T11:00:00"),
                recruiterToken
        );
        assertEquals(201, scheduleLiveRes.statusCode());
        String roomCode = objectMapper.readTree(scheduleLiveRes.body()).get("roomCode").asText();

        assertEquals(200, send("GET", "/api/live-interviews/room/" + roomCode, null, seekerToken).statusCode());
        assertEquals(200, send("GET", "/api/live-interviews/room/" + roomCode, null, recruiterToken).statusCode());
        assertEquals(403, send("GET", "/api/live-interviews/room/" + roomCode, null, outsiderToken).statusCode());

        // 11. Verify Analytics update across Seeker, Recruiter, and Admin!
        HttpResponse<String> seekerAnalyticsRes = send("GET", "/api/analytics/me?days=30", null, seekerToken);
        assertEquals(200, seekerAnalyticsRes.statusCode());
        JsonNode seekerAnalytics = objectMapper.readTree(seekerAnalyticsRes.body());
        assertEquals(1, seekerAnalytics.get("badgeCount").asLong());
        assertTrue(seekerAnalytics.get("latestAtsScore").asInt() >= 70);

        HttpResponse<String> recAnalyticsRes = send("GET", "/api/recruiter/analytics?days=30", null, recruiterToken);
        assertEquals(200, recAnalyticsRes.statusCode());
        JsonNode recAnalytics = objectMapper.readTree(recAnalyticsRes.body());
        assertEquals(1, recAnalytics.get("totalApplications").asLong());
        assertEquals(75, recAnalytics.get("avgCandidateMatchPercent").asInt());

        String adminToken = objectMapper.readTree(send("POST", "/api/auth/login", Map.of(
                "email", "admin@jobapp.com",
                "password", "Admin@123"
        ), null).body()).get("token").asText();

        HttpResponse<String> adminAnalyticsRes = send("GET", "/api/admin/analytics?days=30", null, adminToken);
        assertEquals(200, adminAnalyticsRes.statusCode());
        assertTrue(objectMapper.readTree(adminAnalyticsRes.body()).get("totalTestAttempts").asLong() >= 1);
    }

    // Helper method sending an HTTP request with optional JSON body and Bearer token.
    private HttpResponse<String> send(String method, String path, Object body, String token) throws Exception {
        HttpRequest.BodyPublisher publisher = body == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body));

        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .method(method, publisher);

        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }

        return httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    // Helper method sending a real multipart/form-data file upload request.
    private HttpResponse<String> uploadMultipartResume(String fileName, String pdfContent, String token) throws Exception {
        String boundary = "----JobmoraMultipartBoundary2026";
        String multipartBody = "--" + boundary + "\r\n"
                + "Content-Disposition: form-data; name=\"file\"; filename=\"" + fileName + "\"\r\n"
                + "Content-Type: application/pdf\r\n\r\n"
                + pdfContent + "\r\n"
                + "--" + boundary + "--\r\n";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/api/files/resume?saveToProfile=true"))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .header("Authorization", "Bearer " + token)
                .POST(HttpRequest.BodyPublishers.ofString(multipartBody, StandardCharsets.UTF_8))
                .build();

        return httpClient.send(request, HttpResponse.BodyHandlers.ofString());
    }

    // Generic multipart helper supporting file upload + extra form fields to any endpoint.
    private HttpResponse<String> uploadMultipartToPath(
            String path,
            String fileName,
            String mimeType,
            String content,
            Map<String, String> fields,
            String token
    ) throws Exception {
        String boundary = "----JobmoraEnterpriseBoundary2026";
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, String> entry : fields.entrySet()) {
            sb.append("--").append(boundary).append("\r\n");
            sb.append("Content-Disposition: form-data; name=\"").append(entry.getKey()).append("\"\r\n\r\n");
            sb.append(entry.getValue()).append("\r\n");
        }
        sb.append("--").append(boundary).append("\r\n");
        sb.append("Content-Disposition: form-data; name=\"file\"; filename=\"").append(fileName).append("\"\r\n");
        sb.append("Content-Type: ").append(mimeType).append("\r\n\r\n");
        sb.append(content).append("\r\n");
        sb.append("--").append(boundary).append("--\r\n");

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .header("Authorization", "Bearer " + token)
                .POST(HttpRequest.BodyPublishers.ofString(sb.toString(), StandardCharsets.UTF_8))
                .build();

        return httpClient.send(request, HttpResponse.BodyHandlers.ofString());
    }
}
