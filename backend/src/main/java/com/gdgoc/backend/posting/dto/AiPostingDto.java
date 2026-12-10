
package com.gdgoc.backend.posting.dto;

import com.gdgoc.backend.posting.entity.Posting;
import tools.jackson.databind.annotation.JsonNaming;
import tools.jackson.databind.PropertyNamingStrategies;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record AiPostingDto(
        String type,
        String title,
        String organizer,
        LocalDate applyStart,
        LocalDate deadline,
        String deadlineType,
        String deadlineNote,
        List<String> tags,
        String summary,
        List<String> eligibilityText,
        Integer minGrade,
        Integer maxGrade,
        List<String> allowedMajors,
        List<String> preferred,
        List<String> requiredDocuments,
        String benefits,
        String activityPeriod,
        Map<String, Object> extra,
        String link,
        String sourceFormat,
        String mode,
        String participation,
        String targetGroup
) {
    public Posting toEntity() {
        Posting posting = new Posting();

        posting.setType(type);
        posting.setTitle(title);
        posting.setOrganizer(organizer);
        posting.setApplyStart(applyStart);
        posting.setDeadline(deadline);
        posting.setDeadlineType(deadlineType);
        posting.setDeadlineNote(deadlineNote);
        posting.setTags(safeList(tags));
        posting.setSummary(summary);
        posting.setEligibilityText(safeList(eligibilityText));
        posting.setMinGrade(minGrade);
        posting.setMaxGrade(maxGrade);
        posting.setAllowedMajors(safeList(allowedMajors));
        posting.setPreferred(safeList(preferred));
        posting.setRequiredDocuments(safeList(requiredDocuments));
        posting.setBenefits(benefits);
        posting.setActivityPeriod(activityPeriod);
        posting.setExtra(convertExtra(extra));
        posting.setLink(link);
        posting.setSourceFormat(
                sourceFormat == null ? "text" : sourceFormat
        );
        posting.setMode(mode);
        posting.setParticipation(
                "무관".equals(participation) ? "둘다" : participation
        );
        posting.setTargetGroup(targetGroup);

        return posting;
    }

    private static List<String> safeList(List<String> values) {
        return values == null
                ? new ArrayList<>()
                : new ArrayList<>(values);
    }

    private static Map<String, Object> convertExtra(
            Map<String, Object> extra
    ) {
        if (extra == null) {
            return null;
        }

        Map<String, Object> result = new LinkedHashMap<>();

        extra.forEach((key, value) -> {
            String[] parts = key.split("_");
            StringBuilder camelKey = new StringBuilder(parts[0]);

            for (int i = 1; i < parts.length; i++) {
                if (!parts[i].isEmpty()) {
                    camelKey.append(
                            Character.toUpperCase(parts[i].charAt(0))
                    );
                    camelKey.append(parts[i].substring(1));
                }
            }

            if (value != null) {
                result.put(camelKey.toString(), value);
            }
        });

        return result;
    }
}
