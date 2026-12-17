package com.gdgoc.backend.profile.service;

import com.gdgoc.backend.profile.dto.ProfileRequest;
import com.gdgoc.backend.profile.dto.ProfileResponse;
import com.gdgoc.backend.profile.entity.UserProfile;
import com.gdgoc.backend.profile.repository.UserProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class ProfileService {

    private final UserProfileRepository profileRepository;

    private static final Set<String> ALLOWED_INTERESTS = Set.of(
            "IT/개발", "디자인", "마케팅", "경영/창업",
            "공학", "인문/사회", "예술/콘텐츠", "기타"
    );

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "공모전", "인턴십", "장학금", "대외활동"
    );

    public ProfileResponse create(ProfileRequest request) {
        UserProfile profile = new UserProfile();
        applyRequest(profile, request);
        return ProfileResponse.from(profileRepository.save(profile));
    }

    @Transactional(readOnly = true)
    public ProfileResponse get(UUID userId) {
        return ProfileResponse.from(findProfile(userId));
    }

    public ProfileResponse update(UUID userId, ProfileRequest request) {
        UserProfile profile = findProfile(userId);
        applyRequest(profile, request);
        return ProfileResponse.from(profileRepository.save(profile));
    }

    private UserProfile findProfile(UUID userId) {
        return profileRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "프로필을 찾을 수 없습니다."));
    }

    private void applyRequest(UserProfile profile, ProfileRequest request) {

        validateValues(request.interests(), ALLOWED_INTERESTS);
        validateValues(request.preferredTypes(), ALLOWED_TYPES);

        profile.setGrade(request.grade());
        profile.setMajor(request.major().trim());
        profile.setInterests(safeList(request.interests()));
        profile.setPreferredTypes(safeList(request.preferredTypes()));
        profile.setActivities(
                request.activities() == null || request.activities().isBlank()
                        ? null : request.activities().trim());
        profile.setInterestKeywords(safeList(request.interestKeywords()));
        profile.setTeamPreference(request.teamPreference());
        profile.setModePreference(request.modePreference());
    }

    private List<String> safeList(List<String> values) {
        if (values == null) {
            return new ArrayList<>();
        }

        return new ArrayList<>(values.stream()
                .filter(v -> v != null && !v.isBlank())
                .map(String::trim)
                .distinct()
                .toList());
    }

    private void validateValues(List<String> values, Set<String> allowed) {
        if (values != null && values.stream()
                .anyMatch(v -> v == null || !allowed.contains(v))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "허용되지 않은 선택 항목입니다.");
        }
    }
}