package com.jobapp.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Verified skill credential automatically awarded when a candidate passes a SkillTest (valid for 12 months).
 */
@Entity
@Table(
        name = "skill_badges",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "skill"}),
        indexes = {
                @Index(name = "idx_skill_badges_user_id", columnList = "user_id"),
                @Index(name = "idx_skill_badges_skill", columnList = "skill")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SkillBadge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 120)
    private String skill;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32, columnDefinition = "VARCHAR(32)")
    private SkillLevel level;

    @Column(nullable = false)
    private Integer scorePercent;

    @Column(nullable = false)
    private LocalDateTime earnedAt;

    @Column(nullable = false)
    private LocalDateTime expiresAt;
}
