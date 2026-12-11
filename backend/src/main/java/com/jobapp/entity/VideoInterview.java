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
 * Represents an asynchronous recorded video interview assigned by a recruiter to an applicant.
 */
@Entity
@Table(
        name = "video_interviews",
        indexes = {
                @Index(name = "idx_video_interviews_app_id", columnList = "application_id"),
                @Index(name = "idx_video_interviews_candidate_id", columnList = "candidate_id"),
                @Index(name = "idx_video_interviews_recruiter_id", columnList = "recruiter_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class VideoInterview {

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

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32, columnDefinition = "VARCHAR(32)")
    private VideoInterviewStatus status = VideoInterviewStatus.INVITED;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String questionsJson;

    private LocalDateTime deadline;

    private Integer recruiterRating;

    @Column(columnDefinition = "TEXT")
    private String recruiterNotes;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    // Initializes timestamp and INVITED status when a new video interview invite is saved.
    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = VideoInterviewStatus.INVITED;
        }
    }
}
