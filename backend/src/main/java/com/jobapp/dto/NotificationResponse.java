package com.jobapp.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Notification item returned to the navbar bell dropdown.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {

    private Long id;
    private String message;

    // Explicit JSON property ensures Jackson always serializes this field as "isRead".
    @JsonProperty("isRead")
    private boolean isRead;

    private LocalDateTime createdAt;
}
