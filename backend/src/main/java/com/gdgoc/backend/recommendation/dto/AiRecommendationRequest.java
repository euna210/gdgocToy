package com.gdgoc.backend.recommendation.dto;

import com.gdgoc.backend.profile.dto.ProfileResponse;
import com.gdgoc.backend.posting.dto.PostingResponse;

import java.util.List;

public record AiRecommendationRequest(
        ProfileResponse profile,
        List<PostingResponse> postings,
        int topN
) {
}