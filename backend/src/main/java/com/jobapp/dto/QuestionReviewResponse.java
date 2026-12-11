package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Per-question evaluation item shown after a skill test attempt has been submitted.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class QuestionReviewResponse {

    private Long questionId;
    private String text;
    private String optionA;
    private String optionB;
    private String optionC;
    private String optionD;
    private String selectedOption;
    private String correctOption;
    private boolean correct;
    private String explanation;
}
