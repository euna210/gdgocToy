package com.gdgoc.backend.analysis.controller;

import com.gdgoc.backend.analysis.dto.AnalysisRequest;
import com.gdgoc.backend.analysis.dto.AnalysisResponse;
import com.gdgoc.backend.analysis.service.AnalysisService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/analysis")
@RequiredArgsConstructor
public class AnalysisController {

    private final AnalysisService analysisService;

    @PostMapping("/url")
    public AnalysisResponse analyzeUrl(
            @RequestBody AnalysisRequest request
    ) {
        return analysisService.analyzeUrl(request.url());
    }

    @PostMapping("/text")
    public AnalysisResponse analyzeText(
            @RequestBody AnalysisRequest request
    ) {
        return analysisService.analyzeText(request.text());
    }

    @PostMapping(
            value = "/pdf",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public AnalysisResponse analyzePdf(
            @RequestParam("file") MultipartFile file
    ) {
        return analysisService.analyzePdf(file);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleException(
            ResponseStatusException e
    ) {
        return ResponseEntity
                .status(e.getStatusCode())
                .body(Map.of(
                        "message",
                        e.getReason() == null
                                ? "요청 처리에 실패했습니다."
                                : e.getReason()
                ));
    }
}