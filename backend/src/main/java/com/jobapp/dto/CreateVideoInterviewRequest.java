package com.jobapp.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Request payload used by a recruiter to invite an applicant to an asynchronous recorded video interview.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CreateVideoInterviewRequest {

    @NotEmpty(message = "Please provide at least one video interview question")
    private List<String> questions;

    private LocalDateTime deadline;
}
