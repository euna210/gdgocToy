package com.gdgoc.backend.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AiRecommendationResponse(
        List<RecommendationResponse> recommendations
) {
}