package com.jobapp.service;

import com.jobapp.dto.UpdateProfileRequest;
import com.jobapp.dto.UserResponse;
import com.jobapp.entity.Company;
import com.jobapp.entity.Role;
import com.jobapp.entity.User;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.CompanyRepository;
import com.jobapp.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/**
 * Handles reading and updating user profiles and converting User entities into DTOs.
 */
@Service
public class UserService {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;

    // Injects user and company repositories for profile lookups.
    public UserService(UserRepository userRepository, CompanyRepository companyRepository) {
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
    }

    // Loads the User entity for an authenticated email or throws 404 if missing.
    @Transactional(readOnly = true)
    public User getUserEntityByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User account not found"));
    }

    // Returns the profile DTO for the currently authenticated user.
    @Transactional(readOnly = true)
    public UserResponse getMyProfile(String email) {
        User user = getUserEntityByEmail(email);
        return toUserResponse(user);
    }

    // Updates editable profile fields (name, phone, headline, location, skills, resumeUrl) for the logged-in user.
    @Transactional
    public UserResponse updateMyProfile(String email, UpdateProfileRequest request) {
        User user = getUserEntityByEmail(email);

        user.setFullName(request.getFullName().trim());
        user.setPhone(trimOrNull(request.getPhone()));
        user.setHeadline(trimOrNull(request.getHeadline()));
        user.setLocation(trimOrNull(request.getLocation()));
        user.setSkills(trimOrNull(request.getSkills()));
        if (request.getResumeUrl() != null) {
            user.setResumeUrl(trimOrNull(request.getResumeUrl()));
        }
        if (request.getResumeFileName() != null) {
            user.setResumeFileName(trimOrNull(request.getResumeFileName()));
        }

        User updated = userRepository.save(user);
        return toUserResponse(updated);
    }

    // Converts a User entity into a UserResponse DTO without exposing the hashed password.
    public UserResponse toUserResponse(User user) {
        Long companyId = null;
        String companyName = null;

        // Include primary company summary for recruiters so their dashboard knows which company they represent.
        if (user.getRole() == Role.RECRUITER) {
            Optional<Company> companyOpt = companyRepository.findFirstByOwnerId(user.getId());
            if (companyOpt.isPresent()) {
                companyId = companyOpt.get().getId();
                companyName = companyOpt.get().getName();
            }
        }

        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getPhone(),
                user.getHeadline(),
                user.getLocation(),
                user.getSkills(),
                user.getResumeUrl(),
                user.getResumeFileName(),
                user.getCreatedAt(),
                companyId,
                companyName
        );
    }

    // Returns a trimmed string or null if the input is blank.
    private String trimOrNull(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
    }
}
