package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Response returned after uploading a candidate resume document (PDF, DOC, or DOCX).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ResumeUploadResponse {

    private String resumeUrl;
    private String resumeFileName;
    private long sizeBytes;
}
