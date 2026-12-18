package com.gdgoc.backend.profile.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "user_profiles")
@Getter
@Setter
public class UserProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private Integer grade;

    @Column(nullable = false)
    private String major;

    @ElementCollection
    @CollectionTable(
            name = "profile_interests",
            joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "interest")
    private List<String> interests = new ArrayList<>();

    @ElementCollection
    @CollectionTable(
            name = "profile_preferred_types",
            joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "preferred_type")
    private List<String> preferredTypes = new ArrayList<>();

    @Column(length = 2000)
    private String activities;

    @ElementCollection
    @CollectionTable(
            name = "profile_interest_keywords",
            joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "keyword")
    private List<String> interestKeywords = new ArrayList<>();

    private String teamPreference;

    private String modePreference;
}