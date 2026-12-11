package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Paginated list wrapper for job search results.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class JobPageResponse {

    private List<JobResponse> content;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private boolean last;
}
