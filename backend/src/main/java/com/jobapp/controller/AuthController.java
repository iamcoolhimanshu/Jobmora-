package com.jobapp.controller;

import com.jobapp.dto.AuthResponse;
import com.jobapp.dto.LoginRequest;
import com.jobapp.dto.RegisterRequest;
import com.jobapp.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Exposes public authentication endpoints for signing up and logging into Jobmora.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    // Injects AuthService to handle signup and login requests.
    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // Registers a new Job Seeker or Recruiter account and returns a JWT token.
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Validates credentials and returns a JWT token along with the user's profile.
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }
}
