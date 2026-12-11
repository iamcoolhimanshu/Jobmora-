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
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Represents a scheduled real-time WebRTC live video interview room shared strictly by one recruiter and one candidate.
 */
@Entity
@Table(
        name = "live_interviews",
        indexes = {
                @Index(name = "idx_live_interviews_room_code", columnList = "roomCode"),
                @Index(name = "idx_live_interviews_app_id", columnList = "application_id"),
                @Index(name = "idx_live_interviews_candidate_id", columnList = "candidate_id"),
                @Index(name = "idx_live_interviews_recruiter_id", columnList = "recruiter_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LiveInterview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id", nullable = false)
    private Application application;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recruiter_id", nullable = false)
    private User recruiter;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "candidate_id", nullable = false)
    private User candidate;

    @Column(nullable = false)
    private LocalDateTime scheduledAt;

    @Column(nullable = false, unique = true, length = 64)
    private String roomCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32, columnDefinition = "VARCHAR(32)")
    private LiveInterviewStatus status = LiveInterviewStatus.SCHEDULED;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    // Initializes creation timestamp and SCHEDULED status on insert.
    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = LiveInterviewStatus.SCHEDULED;
        }
    }
}
