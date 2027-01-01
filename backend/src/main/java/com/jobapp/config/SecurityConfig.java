package com.jobapp.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobapp.dto.ErrorResponse;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

/**
 * Configures Spring Security with stateless JWT authentication, BCrypt password hashing, CORS, and role-based routes.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtFilter jwtFilter;
    private final ObjectMapper objectMapper;
    private final String allowedOrigins;

    // Injects the custom JWT filter, JSON serializer, and CORS origins from configuration.
    public SecurityConfig(
            JwtFilter jwtFilter,
            ObjectMapper objectMapper,
            @Value("${app.cors.allowed-origins}") String allowedOrigins
    ) {
        this.jwtFilter = jwtFilter;
        this.objectMapper = objectMapper;
        this.allowedOrigins = allowedOrigins;
    }

    // Defines the HTTP security rules, stateless session policy, and custom 401/403 JSON responses.
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // Disable CSRF because we use stateless JWT tokens instead of browser cookies.
                .csrf(AbstractHttpConfigurer::disable)
                // Enable CORS using the corsConfigurationSource bean below.
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                // Never create an HTTP session; every request must carry its own JWT.
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // Return clean JSON errors for 401 Unauthorized (missing/invalid token) and 403 Forbidden (wrong role).
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, authException) ->
                                writeJsonError(response, HttpStatus.UNAUTHORIZED, "Authentication required. Please log in."))
                        .accessDeniedHandler((request, response, accessDeniedException) ->
                                writeJsonError(response, HttpStatus.FORBIDDEN, "Access denied. You do not have the required role."))
                )
                .authorizeHttpRequests(auth -> auth
                        // Allow browser CORS preflight OPTIONS requests.
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Public authentication, WebSocket handshake (/ws), certificate verification, and OpenAPI docs.
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers("/ws/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/certificates/verify/**").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()

                        // Job Seeker specific routes MUST be declared before the public GET /api/jobs/* wildcard.
                        .requestMatchers(HttpMethod.GET, "/api/jobs/recommended").hasRole("JOB_SEEKER")
                        .requestMatchers(HttpMethod.GET, "/api/jobs/*/match").hasRole("JOB_SEEKER")
                        .requestMatchers(HttpMethod.POST, "/api/jobs/*/apply").hasRole("JOB_SEEKER")
                        .requestMatchers(HttpMethod.POST, "/api/jobs/*/save").hasRole("JOB_SEEKER")
                        .requestMatchers(HttpMethod.DELETE, "/api/jobs/*/save").hasRole("JOB_SEEKER")
                        .requestMatchers("/api/applications/**").hasRole("JOB_SEEKER")
                        .requestMatchers("/api/saved-jobs/**").hasRole("JOB_SEEKER")
                        .requestMatchers("/api/skill-tests/**").hasRole("JOB_SEEKER")
                        .requestMatchers("/api/certificates/me").hasRole("JOB_SEEKER")
                        .requestMatchers("/api/resume/**").hasRole("JOB_SEEKER")
                        .requestMatchers("/api/badges/me").hasRole("JOB_SEEKER")
                        .requestMatchers("/api/mock-interviews/**").hasRole("JOB_SEEKER")
                        .requestMatchers("/api/analytics/**").hasRole("JOB_SEEKER")

                        // Public job browsing, homepage stats, and resume/video document playback endpoints.
                        .requestMatchers(HttpMethod.GET, "/api/jobs", "/api/jobs/stats", "/api/jobs/*").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/files/resumes/**", "/api/files/videos/**").permitAll()

                        // Recruiter-only endpoints.
                        .requestMatchers("/api/recruiter/**").hasRole("RECRUITER")

                        // Admin-only endpoints.
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        // All other endpoints (profile, notifications) require any valid logged-in user.
                        .anyRequest().authenticated()
                )
                // Run our JwtFilter before Spring's default username/password authentication filter.
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    // Provides the BCrypt password encoder used to hash passwords on signup and verify them on login.
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Configures CORS so the React frontend on http://localhost:5173 can call this API.
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        List<String> origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        configuration.setAllowedOriginPatterns(origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    // Helper method that writes a standard ErrorResponse JSON body directly to the servlet response.
    private void writeJsonError(HttpServletResponse response, HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ErrorResponse error = new ErrorResponse(LocalDateTime.now(), status.value(), message);
        objectMapper.writeValue(response.getOutputStream(), error);
    }
}
