package com.jobapp.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobapp.dto.MockInterviewAnswerRequest;
import com.jobapp.dto.MockInterviewAnswerResponse;
import com.jobapp.dto.MockInterviewResponse;
import com.jobapp.dto.StartMockInterviewRequest;
import com.jobapp.entity.MockInterview;
import com.jobapp.entity.MockInterviewAnswer;
import com.jobapp.entity.MockInterviewStatus;
import com.jobapp.entity.User;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.MockInterviewAnswerRepository;
import com.jobapp.repository.MockInterviewRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Manages private AI Mock Interview sessions: generating questions, scoring per-question answers, and summarizing feedback.
 */
@Service
public class MockInterviewService {

    private final MockInterviewRepository mockInterviewRepository;
    private final MockInterviewAnswerRepository answerRepository;
    private final UserService userService;
    private final AiService aiService;
    private final ObjectMapper objectMapper;

    // Injects repositories, user service, shared AI service, and JSON mapper.
    public MockInterviewService(
            MockInterviewRepository mockInterviewRepository,
            MockInterviewAnswerRepository answerRepository,
            UserService userService,
            AiService aiService,
            ObjectMapper objectMapper
    ) {
        this.mockInterviewRepository = mockInterviewRepository;
        this.answerRepository = answerRepository;
        this.userService = userService;
        this.aiService = aiService;
        this.objectMapper = objectMapper;
    }

    // Starts a new AI mock interview session and saves the generated interview question prompts.
    @Transactional
    public MockInterviewResponse startSession(StartMockInterviewRequest request, String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        int count = request.getQuestionCount() != null
                ? Math.min(Math.max(request.getQuestionCount(), 3), 10)
                : 5;

        MockInterview interview = new MockInterview();
        interview.setUser(seeker);
        interview.setRole(request.getRole().trim());
        interview.setSkill(request.getSkill().trim());
        interview.setLevel(request.getLevel());
        interview.setStatus(MockInterviewStatus.IN_PROGRESS);
        MockInterview saved = mockInterviewRepository.save(interview);

        List<String> questions = aiService.generateMockInterviewQuestions(
                saved.getRole(),
                saved.getSkill(),
                saved.getLevel().name(),
                count
        );

        List<MockInterviewAnswer> slots = new ArrayList<>();
        for (int i = 0; i < questions.size(); i++) {
            MockInterviewAnswer slot = new MockInterviewAnswer();
            slot.setMockInterview(saved);
            slot.setQuestionIndex(i);
            slot.setQuestionText(questions.get(i));
            slots.add(slot);
        }
        List<MockInterviewAnswer> savedSlots = answerRepository.saveAll(slots);
        return toResponse(saved, savedSlots);
    }

    // Evaluates and saves the candidate's response for one question index using 0-10 AI scoring and hints.
    @Transactional
    public MockInterviewAnswerResponse submitAnswer(
            Long interviewId,
            MockInterviewAnswerRequest request,
            String seekerEmail
    ) {
        MockInterview interview = getOwnedInterview(interviewId, seekerEmail);
        if (interview.getStatus() == MockInterviewStatus.COMPLETED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This mock interview has already been finished");
        }

        MockInterviewAnswer slot = answerRepository
                .findByMockInterviewIdAndQuestionIndex(interview.getId(), request.getQuestionIndex())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Question index not found in this interview"));

        AiService.AnswerEvaluation evaluation = aiService.evaluateInterviewAnswer(
                interview.getRole(),
                interview.getSkill(),
                slot.getQuestionText(),
                request.getAnswerText()
        );

        slot.setAnswerText(request.getAnswerText().trim());
        slot.setScore(evaluation.score());
        slot.setFeedback(evaluation.feedback());
        slot.setIdealAnswerHint(evaluation.idealAnswerHint());
        MockInterviewAnswer updated = answerRepository.save(slot);

        return toAnswerResponse(updated);
    }

    // Completes the mock interview session, computing overall score (0-100), strengths, weaknesses, and tips.
    @Transactional
    public MockInterviewResponse finishSession(Long interviewId, String seekerEmail) {
        MockInterview interview = getOwnedInterview(interviewId, seekerEmail);
        List<MockInterviewAnswer> slots = answerRepository.findByMockInterviewIdOrderByQuestionIndexAsc(interview.getId());

        if (interview.getStatus() == MockInterviewStatus.COMPLETED) {
            return toResponse(interview, slots);
        }

        List<String> questions = new ArrayList<>();
        List<String> answers = new ArrayList<>();
        List<Integer> scores = new ArrayList<>();

        for (MockInterviewAnswer slot : slots) {
            questions.add(slot.getQuestionText());
            answers.add(slot.getAnswerText() != null ? slot.getAnswerText() : "");
            scores.add(slot.getScore() != null ? slot.getScore() : 0);
        }

        AiService.InterviewSummary summary = aiService.summarizeInterview(
                interview.getRole(),
                interview.getSkill(),
                questions,
                answers,
                scores
        );

        Map<String, Object> feedbackMap = new LinkedHashMap<>();
        feedbackMap.put("strengths", summary.strengths());
        feedbackMap.put("weaknesses", summary.weaknesses());
        feedbackMap.put("tips", summary.tips());

        interview.setOverallScore(summary.overallScore());
        interview.setStatus(MockInterviewStatus.COMPLETED);
        try {
            interview.setFeedbackJson(objectMapper.writeValueAsString(feedbackMap));
        } catch (Exception ex) {
            interview.setFeedbackJson("{}");
        }

        MockInterview completed = mockInterviewRepository.save(interview);
        return toResponse(completed, slots);
    }

    // Lists all mock interview sessions practiced by the logged-in job seeker, newest first.
    @Transactional(readOnly = true)
    public List<MockInterviewResponse> listMySessions(String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        return mockInterviewRepository.findByUserIdOrderByCreatedAtDesc(seeker.getId())
                .stream()
                .map(session -> toResponse(
                        session,
                        answerRepository.findByMockInterviewIdOrderByQuestionIndexAsc(session.getId())
                ))
                .toList();
    }

    // Retrieves full details for a single mock interview session owned by the logged-in job seeker.
    @Transactional(readOnly = true)
    public MockInterviewResponse getSession(Long interviewId, String seekerEmail) {
        MockInterview interview = getOwnedInterview(interviewId, seekerEmail);
        List<MockInterviewAnswer> slots = answerRepository.findByMockInterviewIdOrderByQuestionIndexAsc(interview.getId());
        return toResponse(interview, slots);
    }

    // Verifies the mock interview exists and belongs to the requesting job seeker.
    private MockInterview getOwnedInterview(Long interviewId, String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        MockInterview interview = mockInterviewRepository.findById(interviewId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Mock interview session not found"));
        if (!interview.getUser().getId().equals(seeker.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot access another user's mock interview");
        }
        return interview;
    }

    // Maps a MockInterviewAnswer entity into its response DTO.
    private MockInterviewAnswerResponse toAnswerResponse(MockInterviewAnswer slot) {
        return new MockInterviewAnswerResponse(
                slot.getId(),
                slot.getQuestionIndex(),
                slot.getQuestionText(),
                slot.getAnswerText(),
                slot.getScore(),
                slot.getFeedback(),
                slot.getIdealAnswerHint()
        );
    }

    // Maps a MockInterview entity + answers + feedbackJson into a complete MockInterviewResponse DTO.
    @SuppressWarnings("unchecked")
    private MockInterviewResponse toResponse(MockInterview interview, List<MockInterviewAnswer> slots) {
        List<String> strengths = List.of();
        List<String> weaknesses = List.of();
        List<String> tips = List.of();

        if (interview.getFeedbackJson() != null && !interview.getFeedbackJson().isBlank()) {
            try {
                Map<String, Object> parsed = objectMapper.readValue(interview.getFeedbackJson(), new TypeReference<>() {});
                if (parsed.get("strengths") instanceof List<?> s) {
                    strengths = s.stream().map(String::valueOf).toList();
                }
                if (parsed.get("weaknesses") instanceof List<?> w) {
                    weaknesses = w.stream().map(String::valueOf).toList();
                }
                if (parsed.get("tips") instanceof List<?> t) {
                    tips = t.stream().map(String::valueOf).toList();
                }
            } catch (Exception ignored) {
            }
        }

        List<MockInterviewAnswerResponse> answerDtos = slots.stream()
                .map(this::toAnswerResponse)
                .toList();

        return new MockInterviewResponse(
                interview.getId(),
                interview.getRole(),
                interview.getSkill(),
                interview.getLevel(),
                interview.getStatus(),
                interview.getOverallScore(),
                strengths,
                weaknesses,
                tips,
                interview.getCreatedAt(),
                answerDtos
        );
    }
}
