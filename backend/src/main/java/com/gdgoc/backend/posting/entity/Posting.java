package com.gdgoc.backend.posting.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "postings")
@Getter
@Setter
@NoArgsConstructor
public class Posting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String type;

    @Column(nullable = false)
    private String title;

    private String organizer;

    private LocalDate applyStart;

    private LocalDate deadline;

    @Column(nullable = false)
    private String deadlineType;

    private String deadlineNote;

    private String link;

    @Column(length = 2000)
    private String summary;

    private Integer minGrade;

    private Integer maxGrade;

    private String benefits;

    private String activityPeriod;

    private String participation;

    private String mode;

    private String targetGroup;

    @Column(nullable = false)
    private String sourceFormat = "text";

    @ElementCollection
    @CollectionTable(name = "posting_tags", joinColumns = @JoinColumn(name = "posting_id"))
    @Column(name = "tag")
    private List<String> tags = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "posting_eligibility", joinColumns = @JoinColumn(name = "posting_id"))
    @Column(name = "eligibility_text", length = 2000)
    @OrderColumn(name = "item_order")
    private List<String> eligibilityText = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "posting_allowed_majors", joinColumns = @JoinColumn(name = "posting_id"))
    @Column(name = "major")
    private List<String> allowedMajors = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "posting_preferred", joinColumns = @JoinColumn(name = "posting_id"))
    @Column(name = "preferred", length = 2000)
    @OrderColumn(name = "item_order")
    private List<String> preferred = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "posting_required_documents", joinColumns = @JoinColumn(name = "posting_id"))
    @Column(name = "document", length = 1000)
    @OrderColumn(name = "item_order")
    private List<String> requiredDocuments = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> extra;

    private String imageUrl;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}