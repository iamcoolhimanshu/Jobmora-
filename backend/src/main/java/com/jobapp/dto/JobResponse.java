package com.jobapp.dto;

import com.jobapp.entity.JobType;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Detailed job response used across search, job detail, recommendations, and recruiter views.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class JobResponse {

    private Long id;
    private String title;
    private String description;
    private CompanyResponse company;
    private String location;
    private JobType jobType;
    private Integer experienceMin;
    private Integer experienceMax;
    private Integer salaryMin;
    private Integer salaryMax;
    private String skills;
    private boolean active;
    private Long postedById;
    private String postedByName;
    private LocalDateTime createdAt;

    // Extra contextual fields populated depending on the endpoint.
    private long applicationCount;
    private Integer matchPercent;
    private boolean saved;
    private boolean applied;
}
