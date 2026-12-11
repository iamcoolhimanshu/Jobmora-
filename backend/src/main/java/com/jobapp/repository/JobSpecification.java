package com.jobapp.repository;

import com.jobapp.entity.Company;
import com.jobapp.entity.Job;
import com.jobapp.entity.JobType;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

/**
 * Builds dynamic JPA Specifications for filtering active jobs by keyword, location, type, salary, and experience.
 */
public class JobSpecification {

    // Combines all optional search parameters into a single SQL WHERE clause.
    public static Specification<Job> filterJobs(
            String keyword,
            String location,
            JobType jobType,
            Integer minSalary,
            Integer maxExperience
    ) {
        return (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Public search only returns open (active) job postings.
            predicates.add(criteriaBuilder.isTrue(root.get("active")));

            // Keyword matches job title, skills, description, or company name (case-insensitive).
            if (keyword != null && !keyword.trim().isEmpty()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                Join<Job, Company> companyJoin = root.join("company");

                Predicate titleMatch = criteriaBuilder.like(criteriaBuilder.lower(root.get("title")), pattern);
                Predicate skillsMatch = criteriaBuilder.like(criteriaBuilder.lower(root.get("skills")), pattern);
                Predicate descMatch = criteriaBuilder.like(criteriaBuilder.lower(root.get("description")), pattern);
                Predicate companyMatch = criteriaBuilder.like(criteriaBuilder.lower(companyJoin.get("name")), pattern);

                predicates.add(criteriaBuilder.or(titleMatch, skillsMatch, descMatch, companyMatch));
            }

            // Location performs a case-insensitive partial match (e.g. "Bengaluru" or "Remote").
            if (location != null && !location.trim().isEmpty()) {
                String locPattern = "%" + location.trim().toLowerCase() + "%";
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(root.get("location")), locPattern));
            }

            // Exact match on employment type enum (FULL_TIME, REMOTE, INTERNSHIP, etc.).
            if (jobType != null) {
                predicates.add(criteriaBuilder.equal(root.get("jobType"), jobType));
            }

            // Include jobs whose maximum salary is at least the candidate's desired minimum salary.
            if (minSalary != null && minSalary > 0) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("salaryMax"), minSalary));
            }

            // Include jobs whose minimum required experience does not exceed the candidate's experience filter.
            if (maxExperience != null && maxExperience >= 0) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("experienceMin"), maxExperience));
            }

            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
    }
}
