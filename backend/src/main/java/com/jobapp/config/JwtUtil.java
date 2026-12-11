package com.jobapp.config;

import com.jobapp.entity.Role;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

/**
 * Utility class responsible for creating, parsing, and validating JWT tokens.
 */
@Component
public class JwtUtil {

    private final SecretKey signingKey;
    private final long expirationMs;

    // Initializes the HMAC-SHA256 signing key and token lifetime from application.properties.
    public JwtUtil(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        // Convert the secret string into a cryptographic key for HS256 signing.
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    // Generates a signed JWT containing the user's email (subject) and role claim.
    public String generateToken(String email, Role role) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .subject(email)
                .claim("role", role.name())
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(signingKey)
                .compact();
    }

    // Extracts the email address stored in the JWT subject field.
    public String extractEmail(String token) {
        return parseClaims(token).getSubject();
    }

    // Extracts the user role stored in the JWT "role" claim.
    public String extractRole(String token) {
        return parseClaims(token).get("role", String.class);
    }

    // Verifies the token's cryptographic signature and checks that it has not expired.
    public boolean isTokenValid(String token) {
        try {
            Claims claims = parseClaims(token);
            return claims.getExpiration().after(new Date());
        } catch (JwtException | IllegalArgumentException ex) {
            // Any malformed, tampered, or expired token is treated as invalid.
            return false;
        }
    }

    // Parses and verifies the signed JWT payload using the shared secret key.
    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
