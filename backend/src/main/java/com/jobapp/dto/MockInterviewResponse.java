package com.jobapp.dto;

import com.jobapp.entity.MockInterviewStatus;
import com.jobapp.entity.SkillLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Full AI Mock Interview session response including prompts, per-answer grades, and final summary coaching.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MockInterviewResponse {

    private Long id;
    private String role;
    private String skill;
    private SkillLevel level;
    private MockInterviewStatus status;
    private Integer overallScore;
    private List<String> strengths;
    private List<String> weaknesses;
    private List<String> tips;
    private LocalDateTime createdAt;
    private List<MockInterviewAnswerResponse> answers;
}
