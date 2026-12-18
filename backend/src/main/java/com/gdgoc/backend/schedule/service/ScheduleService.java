package com.gdgoc.backend.schedule.service;

import com.gdgoc.backend.posting.entity.Posting;
import com.gdgoc.backend.posting.repository.PostingRepository;
import com.gdgoc.backend.profile.entity.UserProfile;
import com.gdgoc.backend.profile.repository.UserProfileRepository;
import com.gdgoc.backend.schedule.dto.ScheduleResponse;
import com.gdgoc.backend.schedule.entity.Schedule;
import com.gdgoc.backend.schedule.repository.ScheduleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class ScheduleService {

    private final ScheduleRepository scheduleRepository;
    private final UserProfileRepository profileRepository;
    private final PostingRepository postingRepository;

    // 월별 일정 조회
    @Transactional(readOnly = true)
    public List<ScheduleResponse> getSchedules(
            UUID userId, int year, int month) {

        findUser(userId);

        if (year < 1 || year > 9999 || month < 1 || month > 12) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "잘못된 연도 또는 월입니다.");
        }

        YearMonth yearMonth = YearMonth.of(year, month);

        return scheduleRepository
                .findByUserIdAndDateBetweenOrderByDateAsc(
                        userId,
                        yearMonth.atDay(1),
                        yearMonth.atEndOfMonth())
                .stream()
                .map(ScheduleResponse::from)
                .toList();
    }

    // 사용자 직접 일정 등록
    public ScheduleResponse createSchedule(
            UUID userId, Long postingId) {

        UserProfile user = findUser(userId);

        Posting posting = postingRepository.findById(postingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "공고를 찾을 수 없습니다."));

        if (!canRegister(posting)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "등록 가능한 마감일이 없는 공고입니다.");
        }

        return ScheduleResponse.from(
                registerSchedule(user, posting));
    }

    // 스크랩 시 자동 일정 등록
    public boolean registerAutomatically(
            UserProfile user, Posting posting) {

        if (!canRegister(posting)) {
            return false;
        }

        registerSchedule(user, posting);
        return true;
    }

    // 중복 확인 및 일정 생성
    private Schedule registerSchedule(
            UserProfile user, Posting posting) {

        return scheduleRepository
                .findByUserIdAndPostingId(
                        user.getId(), posting.getId())
                .orElseGet(() -> {
                    Schedule schedule = new Schedule();

                    schedule.setUser(user);
                    schedule.setPosting(posting);
                    schedule.setTitle(posting.getTitle() + " 마감");
                    schedule.setDate(posting.getDeadline());

                    return scheduleRepository.save(schedule);
                });
    }

    // 일정 삭제
    public void deleteSchedule(UUID userId, Long scheduleId) {

        findUser(userId);

        Schedule schedule = scheduleRepository
                .findByIdAndUserId(scheduleId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "일정을 찾을 수 없습니다."));

        scheduleRepository.delete(schedule);
    }

    // 일정 등록 가능 여부
    private boolean canRegister(Posting posting) {
        return "날짜".equals(posting.getDeadlineType())
                && posting.getDeadline() != null
                && !posting.getDeadline().isBefore(LocalDate.now());
    }

    // 사용자 존재 여부 확인
    private UserProfile findUser(UUID userId) {
        return profileRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "프로필을 찾을 수 없습니다."));
    }
}