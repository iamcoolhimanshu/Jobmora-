package com.jobapp.repository;

import com.jobapp.entity.Role;
import com.jobapp.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Database repository for reading and writing User records.
 */
public interface UserRepository extends JpaRepository<User, Long> {

    // Finds a user by their unique email address (used during login and JWT verification).
    Optional<User> findByEmail(String email);

    // Checks if an email is already registered before creating a new account.
    boolean existsByEmail(String email);

    // Counts users belonging to a specific role for dashboard statistics.
    long countByRole(Role role);

    // Lists all users ordered by newest registration first for the admin dashboard.
    List<User> findAllByOrderByCreatedAtDesc();
}
