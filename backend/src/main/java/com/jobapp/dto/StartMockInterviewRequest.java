package com.jobapp.dto;

import com.jobapp.entity.SkillLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request payload used by a job seeker to start a private AI Mock Interview session.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StartMockInterviewRequest {

    @NotBlank(message = "Target role is required")
    private String role;

    @NotBlank(message = "Primary focus skill is required")
    private String skill;

    @NotNull(message = "Difficulty level is required")
    private SkillLevel level;

    private Integer questionCount = 5;
}
