package com.jobapp.controller;

import com.jobapp.dto.SkillBadgeResponse;
import com.jobapp.dto.UpdateProfileRequest;
import com.jobapp.dto.UserResponse;
import com.jobapp.service.SkillBadgeService;
import com.jobapp.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Exposes endpoints for reading/updating the logged-in user's profile and viewing a user's verified skill badges.
 */
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final SkillBadgeService skillBadgeService;

    // Injects UserService and SkillBadgeService to fetch profile information and verified badges.
    public UserController(UserService userService, SkillBadgeService skillBadgeService) {
        this.userService = userService;
        this.skillBadgeService = skillBadgeService;
    }

    // Returns the profile details of the currently authenticated user.
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getMyProfile(Authentication authentication) {
        UserResponse profile = userService.getMyProfile(authentication.getName());
        return ResponseEntity.ok(profile);
    }

    // Updates the currently authenticated user's profile information.
    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateMyProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        UserResponse updated = userService.updateMyProfile(authentication.getName(), request);
        return ResponseEntity.ok(updated);
    }

    // Lists all active Verified Skill Badges earned by a specific user ID (used by recruiters and public profiles).
    @GetMapping("/{id}/badges")
    public ResponseEntity<List<SkillBadgeResponse>> getUserBadges(@PathVariable Long id) {
        return ResponseEntity.ok(skillBadgeService.getBadgesForUserId(id));
    }
}
