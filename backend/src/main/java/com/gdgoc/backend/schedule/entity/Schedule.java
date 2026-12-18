package com.gdgoc.backend.schedule.entity;

import com.gdgoc.backend.posting.entity.Posting;
import com.gdgoc.backend.profile.entity.UserProfile;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Entity
@Table(
        name = "schedules",
        uniqueConstraints = @UniqueConstraint(
                columnNames = {"user_id", "posting_id"}
        )
)
@Getter
@Setter
@NoArgsConstructor
public class Schedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserProfile user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "posting_id", nullable = false)
    private Posting posting;

    @Column(nullable = false)
    private String title;

    @Column(name = "schedule_date", nullable = false)
    private LocalDate date;
}