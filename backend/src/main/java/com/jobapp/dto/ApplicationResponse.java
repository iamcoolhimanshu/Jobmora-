package com.jobapp.dto;

import com.jobapp.entity.ApplicationStatus;
import com.jobapp.entity.JobType;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Response payload representing a submitted job application with job, applicant, matchPercent, and verified badges.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ApplicationResponse {

    private Long id;
    private Long jobId;
    private String jobTitle;
    private String companyName;
    private String companyLogoUrl;
    private String jobLocation;
    private JobType jobType;
    private Integer salaryMin;
    private Integer salaryMax;

    private Long applicantId;
    private String applicantName;
    private String applicantEmail;
    private String applicantPhone;
    private String applicantHeadline;
    private String applicantLocation;
    private String applicantSkills;

    private String coverLetter;
    private String resumeUrl;
    private String resumeFileName;
    private ApplicationStatus status;
    private LocalDateTime appliedAt;

    // Enriched candidate screening metadata for recruiter lists and Kanban boards.
    private Integer matchPercent;
    private List<SkillBadgeResponse> verifiedBadges;
}
