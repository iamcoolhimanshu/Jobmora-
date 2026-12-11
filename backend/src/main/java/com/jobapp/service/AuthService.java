package com.jobapp.service;

import com.jobapp.config.JwtUtil;
import com.jobapp.dto.AuthResponse;
import com.jobapp.dto.LoginRequest;
import com.jobapp.dto.RegisterRequest;
import com.jobapp.dto.UserResponse;
import com.jobapp.entity.Company;
import com.jobapp.entity.Role;
import com.jobapp.entity.User;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.CompanyRepository;
import com.jobapp.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Handles user registration, password hashing, login credential checks, and JWT token issuance.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final UserService userService;

    // Injects repositories, password encoder, JWT generator, and user mapper.
    public AuthService(
            UserRepository userRepository,
            CompanyRepository companyRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            UserService userService
    ) {
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.userService = userService;
    }

    // Registers a new Job Seeker or Recruiter, creates a Company for recruiters, and returns a signed JWT.
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        // Prevent duplicate accounts using the same email address.
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }

        // Public signup is only allowed for JOB_SEEKER and RECRUITER accounts.
        if (request.getRole() == Role.ADMIN) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot self-register as ADMIN");
        }

        // Recruiters must provide their company name so they can post jobs right away.
        if (request.getRole() == Role.RECRUITER
                && (request.getCompanyName() == null || request.getCompanyName().trim().isEmpty())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Company name is required when registering as a Recruiter");
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());

        User savedUser = userRepository.save(user);

        // Create the recruiter's company profile automatically during registration.
        if (request.getRole() == Role.RECRUITER) {
            String companyName = request.getCompanyName().trim();
            Company company = new Company();
            company.setName(companyName);
            company.setLocation(request.getCompanyLocation() != null && !request.getCompanyLocation().trim().isEmpty()
                    ? request.getCompanyLocation().trim()
                    : "India");
            company.setWebsite(request.getCompanyWebsite());
            company.setAbout(request.getCompanyAbout() != null && !request.getCompanyAbout().trim().isEmpty()
                    ? request.getCompanyAbout().trim()
                    : companyName + " is hiring great talent on Jobmora.");
            company.setLogoUrl(buildDefaultLogoUrl(companyName));
            company.setOwner(savedUser);
            companyRepository.save(company);
        }

        String token = jwtUtil.generateToken(savedUser.getEmail(), savedUser.getRole());
        UserResponse userResponse = userService.toUserResponse(savedUser);
        return new AuthResponse(token, userResponse);
    }

    // Verifies email and BCrypt password, then returns a fresh JWT and user profile.
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        // Compare plain password against the BCrypt hash stored in the database.
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole());
        UserResponse userResponse = userService.toUserResponse(user);
        return new AuthResponse(token, userResponse);
    }

    // Builds a clean initials-based avatar URL for newly created companies.
    private String buildDefaultLogoUrl(String companyName) {
        String encoded = URLEncoder.encode(companyName, StandardCharsets.UTF_8);
        return "https://ui-avatars.com/api/?name=" + encoded + "&background=4F46E5&color=fff&bold=true";
    }
}
