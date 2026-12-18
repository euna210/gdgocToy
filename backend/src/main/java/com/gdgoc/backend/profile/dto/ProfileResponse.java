package com.gdgoc.backend.profile.dto;

import com.gdgoc.backend.profile.entity.UserProfile;

import java.util.List;
import java.util.UUID;

public record ProfileResponse(
        UUID id,
        Integer grade,
        String major,
        List<String> interests,
        List<String> preferredTypes,
        String activities,
        List<String> interestKeywords,
        String teamPreference,
        String modePreference
) {

    public static ProfileResponse from(UserProfile profile) {
        return new ProfileResponse(
                profile.getId(),
                profile.getGrade(),
                profile.getMajor(),
                List.copyOf(profile.getInterests()),
                List.copyOf(profile.getPreferredTypes()),
                profile.getActivities(),
                List.copyOf(profile.getInterestKeywords()),
                profile.getTeamPreference(),
                profile.getModePreference()
        );
    }
}