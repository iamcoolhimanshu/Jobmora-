package com.jobapp.dto;

import com.jobapp.entity.SkillLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body used by a job seeker to start or resume a timed skill assessment.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StartSkillTestRequest {

    @NotBlank(message = "Skill name is required")
    private String skill;

    @NotNull(message = "Skill difficulty level is required")
    private SkillLevel level;
}
