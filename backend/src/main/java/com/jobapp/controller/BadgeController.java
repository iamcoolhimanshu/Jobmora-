package com.jobapp.controller;

import com.jobapp.dto.SkillBadgeResponse;
import com.jobapp.service.SkillBadgeService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Jobmora REST endpoint allowing authenticated Job Seekers to inspect their earned Verified Skill Badges.
 */
@RestController
@RequestMapping("/api/badges")
public class BadgeController {

    private final SkillBadgeService skillBadgeService;

    // Wires Jobmora's SkillBadgeService into this badge controller.
    public BadgeController(SkillBadgeService skillBadgeService) {
        this.skillBadgeService = skillBadgeService;
    }

    // Returns all non-expired Verified Skill Badges earned by the logged-in Job Seeker.
    @GetMapping("/me")
    public ResponseEntity<List<SkillBadgeResponse>> listMyVerifiedBadges(Authentication auth) {
        return ResponseEntity.ok(skillBadgeService.getMyBadges(auth.getName()));
    }
}
