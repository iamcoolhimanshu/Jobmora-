package com.jobapp.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Represents a timed multiple-choice assessment definition for a specific technical skill and difficulty level.
 */
@Entity
@Table(
        name = "skill_tests",
        uniqueConstraints = @UniqueConstraint(columnNames = {"skill", "level"}),
        indexes = @Index(name = "idx_skill_tests_skill", columnList = "skill")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SkillTest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String skill;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32, columnDefinition = "VARCHAR(32)")
    private SkillLevel level;

    @Column(nullable = false)
    private Integer durationMinutes = 15;

    @Column(nullable = false)
    private Integer passPercent = 70;
}
