
package com.gdgoc.backend.posting.dto;

import com.gdgoc.backend.posting.entity.Posting;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public record PostingResponse(
        Long id,
        String type,
        String title,
        String organizer,
        String summary,
        LocalDate applyStart,
        LocalDate deadline,
        String deadlineType,
        String deadlineNote,
        String link,
        String imageUrl,
        List<String> tags,
        String mode,
        String participation,
        String targetGroup,
        List<String> eligibilityText,
        Integer minGrade,
        Integer maxGrade,
        List<String> allowedMajors,
        List<String> preferred,
        List<String> requiredDocuments,
        String benefits,
        String activityPeriod,
        Map<String, Object> extra,
        LocalDateTime createdAt,
        boolean scrapped) {
    public static PostingResponse from(Posting posting) {
        return from(posting, false);
    }

    public static PostingResponse from(
            Posting posting, boolean scrapped) {
        return new PostingResponse(
                posting.getId(),
                posting.getType(),
                posting.getTitle(),
                posting.getOrganizer(),
                posting.getSummary(),
                posting.getApplyStart(),
                posting.getDeadline(),
                posting.getDeadlineType(),
                posting.getDeadlineNote(),
                posting.getLink(),
                posting.getImageUrl(),
                List.copyOf(posting.getTags()),
                posting.getMode(),
                posting.getParticipation(),
                posting.getTargetGroup(),
                List.copyOf(posting.getEligibilityText()),
                posting.getMinGrade(),
                posting.getMaxGrade(),
                List.copyOf(posting.getAllowedMajors()),
                List.copyOf(posting.getPreferred()),
                List.copyOf(posting.getRequiredDocuments()),
                posting.getBenefits(),
                posting.getActivityPeriod(),
                posting.getExtra(),
                posting.getCreatedAt(),
                scrapped);
    }
}
