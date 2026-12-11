package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * ATS resume analysis report containing score, matched/missing keywords, section audit, and 5 AI tips.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ResumeAnalysisResponse {

    private Long id;
    private String fileName;
    private String resumeUrl;
    private Long targetJobId;
    private String targetJobTitle;
    private int atsScore;
    private List<String> foundKeywords;
    private List<String> missingKeywords;
    private Map<String, Boolean> sections;
    private List<String> suggestions;
    private LocalDateTime createdAt;
}
