package com.jobapp.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Request payload used by a recruiter to schedule a WebRTC Live Interview time slot.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ScheduleLiveInterviewRequest {

    @NotNull(message = "Scheduled date and time are required")
    private LocalDateTime scheduledAt;
}
