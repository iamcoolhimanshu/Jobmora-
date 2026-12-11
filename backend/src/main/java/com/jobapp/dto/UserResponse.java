package com.jobapp.dto;

import com.jobapp.entity.Role;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Safe user profile payload returned by APIs (never includes password).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {

    private Long id;
    private String fullName;
    private String email;
    private Role role;
    private String phone;
    private String headline;
    private String location;
    private String skills;
    private String resumeUrl;
    private String resumeFileName;
    private LocalDateTime createdAt;

    // Populated for recruiters so the frontend can show their company details.
    private Long companyId;
    private String companyName;
}
