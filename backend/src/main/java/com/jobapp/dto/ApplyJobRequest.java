package com.jobapp.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body sent by a job seeker when applying to a job.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ApplyJobRequest {

    @Size(max = 3000, message = "Cover letter must be under 3000 characters")
    private String coverLetter;

    @Size(max = 500, message = "Resume path must be under 500 characters")
    private String resumeUrl;

    @Size(max = 255, message = "Resume file name must be under 255 characters")
    private String resumeFileName;
}
