package com.gdgoc.backend.scrap.dto;

public record ScrapResult(
        Long postingId,
        boolean scrapped,
        boolean scheduleRegistered
) {
}