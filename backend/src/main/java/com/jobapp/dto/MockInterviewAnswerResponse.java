package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Response payload representing one mock interview question along with AI 0-10 score, feedback, and ideal-answer hint.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MockInterviewAnswerResponse {

    private Long id;
    private Integer questionIndex;
    private String questionText;
    private String answerText;
    private Integer score;
    private String feedback;
    private String idealAnswerHint;
}
