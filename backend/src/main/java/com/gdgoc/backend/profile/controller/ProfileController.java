package com.gdgoc.backend.profile.controller;

import com.gdgoc.backend.profile.dto.ProfileRequest;
import com.gdgoc.backend.profile.dto.ProfileResponse;
import com.gdgoc.backend.profile.service.ProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/profiles")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProfileResponse create(
            @Valid @RequestBody ProfileRequest request) {
        return profileService.create(request);
    }

    @GetMapping("/me")
    public ProfileResponse get(
            @RequestHeader("X-User-Id") UUID userId) {
        return profileService.get(userId);
    }

    @PutMapping("/me")
    public ProfileResponse update(
            @RequestHeader("X-User-Id") UUID userId,
            @Valid @RequestBody ProfileRequest request) {
        return profileService.update(userId, request);
    }
}