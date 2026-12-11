package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Safe question payload returned during an active skill test (excludes correctOption and explanation).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class QuestionPromptResponse {

    private Long id;
    private String text;
    private String optionA;
    private String optionB;
    private String optionC;
    private String optionD;
}
