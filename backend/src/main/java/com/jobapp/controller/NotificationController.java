package com.jobapp.controller;

import com.jobapp.dto.NotificationResponse;
import com.jobapp.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Jobmora REST endpoints serving the navbar alert bell and marking alerts read.
 */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    // Wires Jobmora's NotificationService into this controller.
    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    // Loads newest-first in-app alerts belonging to the authenticated Jobmora account.
    @GetMapping
    public ResponseEntity<List<NotificationResponse>> listMyAlerts(Authentication auth) {
        return ResponseEntity.ok(notificationService.getMyNotifications(auth.getName()));
    }

    // Flags a single Jobmora alert item as read for the authenticated account.
    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> acknowledgeAlert(
            @PathVariable Long id,
            Authentication auth
    ) {
        return ResponseEntity.ok(notificationService.markAsRead(id, auth.getName()));
    }
}
