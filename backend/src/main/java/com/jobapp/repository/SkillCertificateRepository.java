package com.jobapp.repository;

import com.jobapp.entity.SkillCertificate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Database repository for HackerRank-style verified SkillCertificate records.
 */
public interface SkillCertificateRepository extends JpaRepository<SkillCertificate, Long> {

    // Finds a certificate by its public shareable verification code (e.g. JM-CERT-2026-AB12CD34).
    Optional<SkillCertificate> findByCertificateCode(String certificateCode);

    // Finds the certificate issued for a specific test attempt, if any.
    Optional<SkillCertificate> findByAttemptId(Long attemptId);

    // Lists all verified certificates earned by a job seeker, newest first.
    List<SkillCertificate> findByUserIdOrderByIssuedAtDesc(Long userId);
}
