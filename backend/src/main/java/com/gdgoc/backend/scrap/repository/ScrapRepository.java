package com.gdgoc.backend.scrap.repository;

import com.gdgoc.backend.scrap.entity.Scrap;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ScrapRepository extends JpaRepository<Scrap, Long> {

    List<Scrap> findByUserIdOrderByCreatedAtDesc(UUID userId);

    boolean existsByUserIdAndPostingId(UUID userId, Long postingId);

    void deleteByUserIdAndPostingId(UUID userId, Long postingId);
}