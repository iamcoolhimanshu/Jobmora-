package com.jobapp.entity;

/**
 * Difficulty tiers used for candidate skill assessments, mock interviews, and earned skill badges.
 */
public enum SkillLevel {
    BEGINNER,
    INTERMEDIATE,
    ADVANCED;

    // Returns numeric tier rank (1 = Bronze/Beginner, 2 = Silver/Intermediate, 3 = Gold/Advanced) to compare badge levels.
    public int rank() {
        return switch (this) {
            case BEGINNER -> 1;
            case INTERMEDIATE -> 2;
            case ADVANCED -> 3;
        };
    }
}
