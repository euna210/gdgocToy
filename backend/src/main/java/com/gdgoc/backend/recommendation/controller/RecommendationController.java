package com.gdgoc.backend.recommendation.controller;

import com.gdgoc.backend.recommendation.dto.RecommendationResponse;
import com.gdgoc.backend.recommendation.service.RecommendationService;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/recommendations")
@RequiredArgsConstructor
public class RecommendationController {

    private final RecommendationService recommendationService;

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "공모전", "인턴십", "장학금", "대외활동");

    @GetMapping
    public List<RecommendationResponse> recommend(
            @RequestHeader(value = "X-User-Id", required = false)
            String userId,
            @RequestParam(required = false) String type) {

        if (userId == null || userId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "사용자 ID가 필요합니다.");
        }

        UUID uuid;

        try {
            uuid = UUID.fromString(userId);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "잘못된 사용자 ID 형식입니다.");
        }

        if (type != null && !type.isBlank()
                && !ALLOWED_TYPES.contains(type.trim())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "허용되지 않은 공고 유형입니다.");
        }

        return recommendationService.recommend(uuid, type);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleException(
            ResponseStatusException e) {

        return ResponseEntity.status(e.getStatusCode())
                .body(Map.of("message",
                        e.getReason() == null
                                ? "요청 처리 중 오류가 발생했습니다."
                                : e.getReason()));
    }
}