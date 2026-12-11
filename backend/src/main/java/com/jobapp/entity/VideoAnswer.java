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
 * Stores a single recorded WebM/MP4 video response uploaded by a candidate for one question in a VideoInterview.
 */
@Entity
@Table(
        name = "video_answers",
        indexes = @Index(name = "idx_video_answers_interview_id", columnList = "video_interview_id")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class VideoAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "video_interview_id", nullable = false)
    private VideoInterview videoInterview;

    @Column(nullable = false)
    private Integer questionIndex;

    @Column(nullable = false)
    private String videoUrl;

    @Column(nullable = false)
    private Integer durationSeconds;

    @Column(nullable = false)
    private LocalDateTime uploadedAt;

    // Sets upload timestamp before inserting a video answer record.
    @PrePersist
    protected void onCreate() {
        if (this.uploadedAt == null) {
            this.uploadedAt = LocalDateTime.now();
        }
    }
}
