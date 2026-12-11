package com.jobapp.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Records a job seeker's attempt at a SkillTest, tracking start/submit timestamps, score, and JSON answers.
 */
@Entity
@Table(
        name = "test_attempts",
        indexes = {
                @Index(name = "idx_test_attempts_user_id", columnList = "user_id"),
                @Index(name = "idx_test_attempts_test_id", columnList = "skill_test_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TestAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "skill_test_id", nullable = false)
    private SkillTest skillTest;

    private Integer scorePercent;

    private Boolean passed;

    @Column(nullable = false)
    private LocalDateTime startedAt;

    private LocalDateTime submittedAt;

    @Column(columnDefinition = "TEXT")
    private String answersJson;

    // Sets the initial start timestamp before inserting a new test attempt row.
    @PrePersist
    protected void onCreate() {
        if (this.startedAt == null) {
            this.startedAt = LocalDateTime.now();
        }
    }
}
