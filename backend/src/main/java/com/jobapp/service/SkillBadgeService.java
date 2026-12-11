package com.jobapp.service;

import com.jobapp.dto.SkillBadgeResponse;
import com.jobapp.entity.SkillBadge;
import com.jobapp.entity.SkillLevel;
import com.jobapp.entity.User;
import com.jobapp.repository.SkillBadgeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Manages verified SkillBadge credentials awarded automatically when candidates pass skill assessments.
 */
@Service
public class SkillBadgeService {

    private final SkillBadgeRepository skillBadgeRepository;
    private final UserService userService;
    private final NotificationService notificationService;

    // Injects badge repository, user lookup, and notification service.
    public SkillBadgeService(
            SkillBadgeRepository skillBadgeRepository,
            UserService userService,
            NotificationService notificationService
    ) {
        this.skillBadgeRepository = skillBadgeRepository;
        this.userService = userService;
        this.notificationService = notificationService;
    }

    // Awards a new badge or upgrades an existing badge to keep the highest level per skill (expires in 12 months).
    @Transactional
    public boolean awardOrUpgradeBadge(User user, String skill, SkillLevel newLevel, int scorePercent) {
        LocalDateTime now = LocalDateTime.now();
        Optional<SkillBadge> existingOpt = skillBadgeRepository.findByUserIdAndSkillIgnoreCase(user.getId(), skill.trim());

        if (existingOpt.isEmpty()) {
            SkillBadge badge = new SkillBadge();
            badge.setUser(user);
            badge.setSkill(skill.trim());
            badge.setLevel(newLevel);
            badge.setScorePercent(scorePercent);
            badge.setEarnedAt(now);
            badge.setExpiresAt(now.plusMonths(12));
            skillBadgeRepository.save(badge);

            notificationService.createNotification(
                    user,
                    "Congratulations! You earned a Verified " + toTierLabel(newLevel) + " Skill Badge in "
                            + skill.trim() + " (" + scorePercent + "%)."
            );
            return true;
        }

        SkillBadge existing = existingOpt.get();
        boolean isExpired = existing.getExpiresAt().isBefore(now);
        boolean isHigherLevel = newLevel.rank() > existing.getLevel().rank();
        boolean isSameLevelBetterScore = newLevel == existing.getLevel() && scorePercent > existing.getScorePercent();

        // Keep the highest level per skill; refresh expiry if upgraded, improved, or previously expired.
        if (isExpired || isHigherLevel || isSameLevelBetterScore) {
            existing.setLevel(isExpired ? newLevel : (isHigherLevel ? newLevel : existing.getLevel()));
            existing.setScorePercent(scorePercent);
            existing.setEarnedAt(now);
            existing.setExpiresAt(now.plusMonths(12));
            skillBadgeRepository.save(existing);

            notificationService.createNotification(
                    user,
                    "Your Verified " + skill.trim() + " Skill Badge was upgraded to "
                            + toTierLabel(existing.getLevel()) + " (" + scorePercent + "%)!"
            );
            return true;
        }

        return false;
    }

    // Lists all active (non-expired) skill badges earned by the logged-in job seeker.
    @Transactional(readOnly = true)
    public List<SkillBadgeResponse> getMyBadges(String seekerEmail) {
        User user = userService.getUserEntityByEmail(seekerEmail);
        return getBadgesForUserId(user.getId());
    }

    // Lists all active (non-expired) skill badges earned by a specific user ID.
    @Transactional(readOnly = true)
    public List<SkillBadgeResponse> getBadgesForUserId(Long userId) {
        return skillBadgeRepository.findByUserIdAndExpiresAtAfterOrderByEarnedAtDesc(userId, LocalDateTime.now())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Maps a SkillBadge entity to its API response DTO including Bronze/Silver/Gold tier label.
    public SkillBadgeResponse toResponse(SkillBadge badge) {
        return new SkillBadgeResponse(
                badge.getId(),
                badge.getUser().getId(),
                badge.getSkill(),
                badge.getLevel(),
                toTierLabel(badge.getLevel()),
                badge.getScorePercent(),
                badge.getEarnedAt(),
                badge.getExpiresAt()
        );
    }

    // Maps difficulty levels to visual badge medal tiers (Bronze, Silver, Gold).
    public static String toTierLabel(SkillLevel level) {
        if (level == null) return "Bronze";
        return switch (level) {
            case BEGINNER -> "Bronze";
            case INTERMEDIATE -> "Silver";
            case ADVANCED -> "Gold";
        };
    }
}
