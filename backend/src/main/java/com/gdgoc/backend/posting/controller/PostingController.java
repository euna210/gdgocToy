package com.gdgoc.backend.posting.controller;

import com.gdgoc.backend.posting.dto.PostingResponse;
import com.gdgoc.backend.posting.service.PostingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/postings")
@RequiredArgsConstructor
public class PostingController {

    private final PostingService postingService;

    @GetMapping
    public List<PostingResponse> getAllPostings(
            @RequestParam(value = "keyword", required = false) String keyword,
            @RequestParam(value = "type", required = false) String type,
            @RequestParam(value = "tag", required = false) String tag,
            @RequestParam(value = "sort", defaultValue = "deadline") String sort,
            @RequestHeader(value = "X-User-Id", required = false) UUID userId) {

        return postingService.getAllPostingResponses(
                keyword, type, tag, sort, userId);
    }

    @GetMapping("/{id}")
    public ResponseEntity<PostingResponse> getPosting(
            @PathVariable("id") Long id,
            @RequestHeader(value = "X-User-Id", required = false) UUID userId) {

        return postingService.getPostingResponse(id, userId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}