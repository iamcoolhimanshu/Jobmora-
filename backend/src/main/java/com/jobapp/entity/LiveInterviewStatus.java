package com.jobapp.entity;

/**
 * Lifecycle states of a scheduled two-participant WebRTC Live Interview session.
 */
public enum LiveInterviewStatus {
    SCHEDULED,
    LIVE,
    ENDED,
    CANCELLED
}
