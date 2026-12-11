package com.jobapp.repository;

import com.jobapp.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Database repository for in-app user notifications.
 */
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // Lists all notifications for a user, newest first.
    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);
}
