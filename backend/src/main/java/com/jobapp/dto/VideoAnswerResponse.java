package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Response payload representing one uploaded candidate video answer clip.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class VideoAnswerResponse {

    private Long id;
    private Integer questionIndex;
    private String videoUrl;
    private Integer durationSeconds;
    private LocalDateTime uploadedAt;
}
