package com.gdgoc.backend.schedule.dto;

import com.gdgoc.backend.schedule.entity.Schedule;

import java.time.LocalDate;

public record ScheduleResponse(
        Long id,
        Long postingId,
        String title,
        LocalDate date
) {
    public static ScheduleResponse from(Schedule schedule) {
        return new ScheduleResponse(
                schedule.getId(),
                schedule.getPosting().getId(),
                schedule.getTitle(),
                schedule.getDate()
        );
    }
}