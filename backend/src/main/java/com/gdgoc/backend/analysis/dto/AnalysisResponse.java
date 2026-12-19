package com.gdgoc.backend.analysis.dto;

import com.gdgoc.backend.posting.dto.PostingResponse;

import java.util.List;

public record AnalysisResponse(
        PostingResponse posting,
        List<String> strategy
) {
}