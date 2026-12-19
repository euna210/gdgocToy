package com.gdgoc.backend.recommendation.service;

import com.gdgoc.backend.posting.dto.PostingResponse;
import com.gdgoc.backend.posting.service.PostingService;
import com.gdgoc.backend.profile.dto.ProfileResponse;
import com.gdgoc.backend.profile.service.ProfileService;
import com.gdgoc.backend.recommendation.client.AiRecommendationClient;
import com.gdgoc.backend.recommendation.dto.AiRecommendationRequest;
import com.gdgoc.backend.recommendation.dto.AiRecommendationResponse;
import com.gdgoc.backend.recommendation.dto.RecommendationResponse;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RecommendationService {

    private final ProfileService profileService;
    private final PostingService postingService;
    private final AiRecommendationClient aiClient;

    public List<RecommendationResponse> recommend(
            UUID userId, String type) {

        ProfileResponse profile = profileService.get(userId);

        List<PostingResponse> postings =
                postingService.getAllPostingResponses(
                        null, null, null, "deadline", userId);

        if (type != null && !type.isBlank()) {
            postings = postings.stream()
                    .filter(p -> type.trim().equals(p.type())
                            || p.scrapped())
                    .toList();
        }

        if (postings.isEmpty()) {
            return List.of();
        }

        AiRecommendationRequest request =
                new AiRecommendationRequest(profile, postings, 20);

        AiRecommendationResponse response;

        try {
            response = aiClient.recommend(request);
        } catch (RestClientException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "추천 서버에 연결할 수 없습니다.", e);
        }

        if (response == null || response.recommendations() == null) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "추천 결과를 받아오지 못했습니다.");
        }

        return response.recommendations().stream()
                .filter(r -> type == null || type.isBlank()
                        || type.trim().equals(r.posting().type()))
                .toList();
    }
}