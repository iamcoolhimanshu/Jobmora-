package com.jobapp.dto;

import com.jobapp.entity.SkillLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Publicly verifiable Skill Certificate payload displayed on the HackerRank-style certificate view.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SkillCertificateResponse {

    private Long id;
    private String certificateCode;
    private Long attemptId;
    private String candidateName;
    private String candidateHeadline;
    private String skill;
    private SkillLevel level;
    private Integer scorePercent;
    private LocalDateTime issuedAt;
    private LocalDateTime expiresAt;
    private boolean valid;
}
