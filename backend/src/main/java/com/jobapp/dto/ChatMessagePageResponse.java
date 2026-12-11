package com.jobapp.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Paginated message history response for GET /api/chat/conversations/{id}/messages.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessagePageResponse {

    private List<ChatMessageResponse> content;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private boolean last;
}
