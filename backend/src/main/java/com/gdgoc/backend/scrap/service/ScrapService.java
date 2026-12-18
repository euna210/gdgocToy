package com.gdgoc.backend.scrap.service;

import com.gdgoc.backend.posting.dto.PostingResponse;
import com.gdgoc.backend.posting.entity.Posting;
import com.gdgoc.backend.posting.repository.PostingRepository;
import com.gdgoc.backend.profile.entity.UserProfile;
import com.gdgoc.backend.profile.repository.UserProfileRepository;
import com.gdgoc.backend.schedule.service.ScheduleService;
import com.gdgoc.backend.scrap.dto.ScrapResult;
import com.gdgoc.backend.scrap.entity.Scrap;
import com.gdgoc.backend.scrap.repository.ScrapRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ScrapService {

    private final ScrapRepository scrapRepository;
    private final UserProfileRepository profileRepository;
    private final PostingRepository postingRepository;
    private final ScheduleService scheduleService;

    // 스크랩 목록 조회
    @Transactional(readOnly = true)
    public List<PostingResponse> getScraps(UUID userId) {

        findUser(userId);

        return scrapRepository
                .findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(scrap -> PostingResponse.from(
                        scrap.getPosting(), true))
                .toList();
    }

    // 스크랩 등록
    public ScrapResult createScrap(
            UUID userId, Long postingId) {

        UserProfile user = findUser(userId);

        Posting posting = postingRepository.findById(postingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "공고를 찾을 수 없습니다."));

        // 중복 스크랩 방지
        if (!scrapRepository.existsByUserIdAndPostingId(
                userId, postingId)) {

            Scrap scrap = new Scrap();
            scrap.setUser(user);
            scrap.setPosting(posting);

            scrapRepository.save(scrap);
        }

        // 마감일이 있는 공고는 일정 자동 등록
        boolean scheduleRegistered =
                scheduleService.registerAutomatically(
                        user, posting);

        return new ScrapResult(
                postingId, true, scheduleRegistered);
    }

    // 스크랩 취소 (기존 일정 유지)
    public void deleteScrap(UUID userId, Long postingId) {

        findUser(userId);

        scrapRepository.deleteByUserIdAndPostingId(
                userId, postingId);
    }

    // 특정 공고의 스크랩 여부 조회
    @Transactional(readOnly = true)
    public boolean isScrapped(UUID userId, Long postingId) {

        findUser(userId);

        return scrapRepository.existsByUserIdAndPostingId(
                userId, postingId);
    }

    // 사용자가 스크랩한 공고 ID 목록
    @Transactional(readOnly = true)
    public Set<Long> getScrappedPostingIds(UUID userId) {

        findUser(userId);

        return scrapRepository
                .findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(scrap -> scrap.getPosting().getId())
                .collect(Collectors.toSet());
    }

    // 사용자 존재 여부 확인
    private UserProfile findUser(UUID userId) {

        return profileRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "프로필을 찾을 수 없습니다."));
    }
}