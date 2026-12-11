package com.jobapp.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request payload submitting a candidate's text or voice-transcribed answer for one mock interview question.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MockInterviewAnswerRequest {

    @NotNull(message = "Question index is required")
    private Integer questionIndex;

    @NotBlank(message = "Answer text cannot be blank")
    private String answerText;
}
