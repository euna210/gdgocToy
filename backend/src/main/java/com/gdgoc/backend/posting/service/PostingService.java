package com.gdgoc.backend.posting.service;

import com.gdgoc.backend.posting.entity.Posting;
import com.gdgoc.backend.posting.repository.PostingRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

import com.gdgoc.backend.posting.dto.PostingResponse;
import com.gdgoc.backend.scrap.service.ScrapService;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PostingService {

    private final PostingRepository postingRepository;
    private final ScrapService scrapService;

    public List<Posting> getAllPostings(
            String keyword,
            String type,
            String tag,
            String sort) {

        Specification<Posting> spec = (root, query, cb) -> cb.conjunction();

        // 키워드 검색: 제목, 주최 기관, 요약
        if (keyword != null && !keyword.isBlank()) {
            String pattern = "%" + keyword.trim()
                    .toLowerCase(Locale.ROOT)
                    .replace("!", "!!")
                    .replace("%", "!%")
                    .replace("_", "!_") + "%";

            spec = spec.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("title")), pattern, '!'),
                    cb.like(cb.lower(root.get("organizer")), pattern, '!'),
                    cb.like(cb.lower(root.get("summary")), pattern, '!')));
        }

        // 공고 유형 필터링
        if (type != null && !type.isBlank()) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("type"), type.trim()));
        }

        // 관심 분야 태그 필터링
        if (tag != null && !tag.isBlank()) {
            spec = spec.and((root, query, cb) -> cb.isMember(tag.trim(), root.<List<String>>get("tags")));
        }

        List<Posting> postings = postingRepository.findAll(spec);

        // 최신 등록순
        if ("latest".equals(sort)) {
            return postings.stream()
                    .sorted(Comparator.comparing(Posting::getCreatedAt)
                            .reversed()
                            .thenComparing(Posting::getId,
                                    Comparator.reverseOrder()))
                    .toList();
        }

        // 마감 임박순 (기본값)
        LocalDate today = LocalDate.now();

        return postings.stream()
                .sorted(Comparator
                        .comparingInt((Posting p) -> deadlineRank(p, today))
                        .thenComparing(Posting::getDeadline,
                                Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Posting::getId))
                .toList();
    }

    private int deadlineRank(Posting posting, LocalDate today) {
        if ("날짜".equals(posting.getDeadlineType())
                && posting.getDeadline() != null) {

            return posting.getDeadline().isBefore(today) ? 2 : 0;
        }

        return 1;
    }

    public Optional<Posting> getPosting(Long id) {
        return postingRepository.findById(id);
    }

    // 사용자별 스크랩 여부를 포함한 공고 목록 조회
    public List<PostingResponse> getAllPostingResponses(
            String keyword,
            String type,
            String tag,
            String sort,
            UUID userId) {

        Set<Long> scrappedIds = userId == null
                ? Set.of()
                : scrapService.getScrappedPostingIds(userId);

        return getAllPostings(keyword, type, tag, sort)
                .stream()
                .map(posting -> PostingResponse.from(
                        posting,
                        scrappedIds.contains(posting.getId())))
                .toList();
    }

    // 사용자별 스크랩 여부를 포함한 공고 상세 조회
    public Optional<PostingResponse> getPostingResponse(
            Long id, UUID userId) {

        boolean scrapped = userId != null
                && scrapService.isScrapped(userId, id);

        return getPosting(id)
                .map(posting -> PostingResponse.from(
                        posting, scrapped));
    }
}