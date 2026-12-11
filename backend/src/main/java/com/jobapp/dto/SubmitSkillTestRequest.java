package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Map;

/**
 * Request body containing candidate MCQ answers keyed by question ID ("A", "B", "C", or "D").
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SubmitSkillTestRequest {

    private Map<Long, String> answers;
}
