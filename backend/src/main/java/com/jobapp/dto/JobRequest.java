package com.jobapp.dto;

import com.jobapp.entity.JobType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body used by recruiters to create or update a job posting.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class JobRequest {

    @NotBlank(message = "Job title is required")
    @Size(min = 3, max = 150, message = "Job title must be between 3 and 150 characters")
    private String title;

    @NotBlank(message = "Job description is required")
    @Size(min = 20, message = "Job description must be at least 20 characters")
    private String description;

    @NotBlank(message = "Location is required")
    @Size(max = 120, message = "Location must be under 120 characters")
    private String location;

    @NotNull(message = "Job type is required")
    private JobType jobType;

    @NotNull(message = "Minimum experience is required")
    @Min(value = 0, message = "Minimum experience cannot be negative")
    private Integer experienceMin;

    @NotNull(message = "Maximum experience is required")
    @Min(value = 0, message = "Maximum experience cannot be negative")
    private Integer experienceMax;

    @NotNull(message = "Minimum salary is required")
    @Min(value = 0, message = "Minimum salary cannot be negative")
    private Integer salaryMin;

    @NotNull(message = "Maximum salary is required")
    @Min(value = 0, message = "Maximum salary cannot be negative")
    private Integer salaryMax;

    @NotBlank(message = "At least one skill is required")
    @Size(max = 1000, message = "Skills list must be under 1000 characters")
    private String skills;

    // Optional on update: allows recruiters to reopen or close a job posting.
    private Boolean active;
}
