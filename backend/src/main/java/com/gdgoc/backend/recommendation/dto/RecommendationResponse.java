package com.gdgoc.backend.recommendation.dto;

import com.gdgoc.backend.posting.dto.PostingResponse;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RecommendationResponse(
        PostingResponse posting,
        double score,
        Fit fit,
        String reason
) {
    public record Fit(
            String status,
            List<String> met,
            List<String> unmet
    ) {
    }
}