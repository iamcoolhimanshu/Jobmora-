package com.jobapp.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Request body for updating the currently logged-in user's profile details.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateProfileRequest {

    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters")
    private String fullName;

    @Size(max = 30, message = "Phone number is too long")
    private String phone;

    @Size(max = 200, message = "Headline must be under 200 characters")
    private String headline;

    @Size(max = 120, message = "Location must be under 120 characters")
    private String location;

    @Size(max = 1000, message = "Skills list must be under 1000 characters")
    private String skills;

    @Size(max = 500, message = "Resume path must be under 500 characters")
    private String resumeUrl;

    @Size(max = 255, message = "Resume file name must be under 255 characters")
    private String resumeFileName;
}
