package com.gdgoc.backend.profile.repository;

import com.gdgoc.backend.profile.entity.UserProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface UserProfileRepository
        extends JpaRepository<UserProfile, UUID> {
}