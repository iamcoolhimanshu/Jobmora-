package com.jobapp.repository;

import com.jobapp.entity.Company;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * Database repository for managing Company profiles owned by recruiters.
 */
public interface CompanyRepository extends JpaRepository<Company, Long> {

    // Finds the first company owned by the given recruiter user ID.
    Optional<Company> findFirstByOwnerId(Long ownerId);
}
