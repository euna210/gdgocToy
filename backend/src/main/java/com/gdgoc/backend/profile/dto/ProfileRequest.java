package com.gdgoc.backend.profile.dto;

import jakarta.validation.constraints.*;

import java.util.List;

public record ProfileRequest(

        @NotNull @Min(1) @Max(4) Integer grade,

        @NotBlank @Size(max = 255) String major,

        @NotEmpty List<@NotBlank String> interests,

        List<String> preferredTypes,

        @Size(max = 2000) String activities,

        @Size(max = 5) List<String> interestKeywords,

        @Pattern(regexp = "팀|개인|무관") String teamPreference,

        @Pattern(regexp = "온라인|오프라인|무관") String modePreference) {
}