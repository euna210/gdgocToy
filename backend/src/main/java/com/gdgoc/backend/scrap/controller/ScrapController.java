package com.gdgoc.backend.scrap.controller;

import com.gdgoc.backend.posting.dto.PostingResponse;
import com.gdgoc.backend.scrap.dto.ScrapResult;
import com.gdgoc.backend.scrap.service.ScrapService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/scraps")
@RequiredArgsConstructor
public class ScrapController {

    private final ScrapService scrapService;

    // 스크랩 목록 조회
    @GetMapping
    public List<PostingResponse> getScraps(
            @RequestHeader("X-User-Id") UUID userId) {

        return scrapService.getScraps(userId);
    }

    // 스크랩 등록
    @PostMapping("/{postingId}")
    public ScrapResult createScrap(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable Long postingId) {

        return scrapService.createScrap(userId, postingId);
    }

    // 스크랩 취소
    @DeleteMapping("/{postingId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteScrap(
            @RequestHeader("X-User-Id") UUID userId,
            @PathVariable Long postingId) {

        scrapService.deleteScrap(userId, postingId);
    }
}