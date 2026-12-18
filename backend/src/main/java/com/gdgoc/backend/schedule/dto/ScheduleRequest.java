package com.gdgoc.backend.schedule.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record ScheduleRequest(
        @NotNull
        @Positive
        Long postingId
) {
}