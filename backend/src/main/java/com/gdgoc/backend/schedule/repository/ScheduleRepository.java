package com.gdgoc.backend.schedule.repository;

import com.gdgoc.backend.schedule.entity.Schedule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ScheduleRepository extends JpaRepository<Schedule, Long> {

    List<Schedule> findByUserIdAndDateBetweenOrderByDateAsc(
            UUID userId, LocalDate start, LocalDate end);

    Optional<Schedule> findByUserIdAndPostingId(
            UUID userId, Long postingId);

    Optional<Schedule> findByIdAndUserId(
            Long id, UUID userId);
}