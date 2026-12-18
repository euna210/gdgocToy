package com.gdgoc.backend.schedule.controller;

import com.gdgoc.backend.schedule.dto.ScheduleRequest;
import com.gdgoc.backend.schedule.dto.ScheduleResponse;
import com.gdgoc.backend.schedule.service.ScheduleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/schedules")
@RequiredArgsConstructor
public class ScheduleController {

    private final ScheduleService scheduleService;

    // 월별 일정 조회
    @GetMapping
    public List<ScheduleResponse> getSchedules(
            @RequestHeader("X-User-Id") UUID userId,
            @RequestParam int year,
            @RequestParam int month) {

        return scheduleService.getSchedules(
                userId, year, month);
    }

    // 일정 직접 등록
    @PostMapping
    public ScheduleResponse createSchedule(
            @RequestHeader("X-User-Id") UUID userId,
            @Valid @RequestBody ScheduleRequest request) {

        return scheduleService.createSchedule(
                userId, request.postingId());
    }

    // 일정 삭제
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSchedule(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable Long id) {

        scheduleService.deleteSchedule(userId, id);
    }
}