
# ERD

## 데이터베이스 구성

- Database: H2 (File Mode)
- ORM: Spring Data JPA / Hibernate
- 핵심 엔티티 4개, 컬렉션 테이블 8개

## Entity Relationship Diagram

```mermaid
erDiagram
    USER_PROFILES ||--o{ SCRAPS : scraps
    POSTINGS ||--o{ SCRAPS : referenced_by
    USER_PROFILES ||--o{ SCHEDULES : manages
    POSTINGS ||--o{ SCHEDULES : referenced_by

    POSTINGS ||--o{ POSTING_TAGS : contains
    POSTINGS ||--o{ POSTING_ELIGIBILITY : contains
    POSTINGS ||--o{ POSTING_ALLOWED_MAJORS : contains
    POSTINGS ||--o{ POSTING_PREFERRED : contains
    POSTINGS ||--o{ POSTING_REQUIRED_DOCUMENTS : contains

    USER_PROFILES ||--o{ PROFILE_INTERESTS : contains
    USER_PROFILES ||--o{ PROFILE_PREFERRED_TYPES : contains
    USER_PROFILES ||--o{ PROFILE_INTEREST_KEYWORDS : contains

    POSTINGS {
        bigint id PK
        varchar type
        varchar title
        varchar organizer
        date apply_start
        date deadline
        varchar deadline_type
        varchar deadline_note
        varchar link
        varchar(2000) summary
        int min_grade
        int max_grade
        varchar benefits
        varchar activity_period
        varchar participation
        varchar mode
        varchar target_group
        varchar source_format
        json extra
        varchar image_url
        timestamp created_at
    }

    USER_PROFILES {
        uuid id PK
        int grade
        varchar major
        varchar(2000) activities
        varchar team_preference
        varchar mode_preference
    }

    SCRAPS {
        bigint id PK
        uuid user_id FK
        bigint posting_id FK
        timestamp created_at
    }

    SCHEDULES {
        bigint id PK
        uuid user_id FK
        bigint posting_id FK
        varchar title
        date schedule_date
    }

    POSTING_TAGS {
        bigint posting_id FK
        varchar tag
    }

    POSTING_ELIGIBILITY {
        bigint posting_id PK, FK
        int item_order PK
        varchar(2000) eligibility_text
    }

    POSTING_ALLOWED_MAJORS {
        bigint posting_id FK
        varchar major
    }

    POSTING_PREFERRED {
        bigint posting_id PK, FK
        int item_order PK
        varchar(2000) preferred
    }

    POSTING_REQUIRED_DOCUMENTS {
        bigint posting_id PK, FK
        int item_order PK
        varchar(1000) document
    }

    PROFILE_INTERESTS {
        uuid profile_id FK
        varchar interest
    }

    PROFILE_PREFERRED_TYPES {
        uuid profile_id FK
        varchar preferred_type
    }

    PROFILE_INTEREST_KEYWORDS {
        uuid profile_id FK
        varchar keyword
    }
```

## 주요 설계

### 사용자 식별

사용자 프로필은 UUID를 기본키로 사용하며, 공고·스크랩·일정은
자동 증가 방식의 BIGINT 기본키를 사용한다.

### 다중값 속성 관리

공고의 태그, 지원 자격, 지원 가능 전공, 우대 조건, 제출 서류와
사용자의 관심 분야, 희망 공고 유형, 세부 관심 키워드는
`@ElementCollection`을 통해 별도 테이블로 관리한다.

지원 자격, 우대 조건, 제출 서류는 `@OrderColumn`을 통해
항목의 순서를 유지한다.

### 공고 유형별 확장 정보

공고 유형에 따라 달라지는 추가 정보는 `extra` JSON 컬럼으로 관리한다.

### 중복 등록 방지

`scraps`와 `schedules`에는 각각 `(user_id, posting_id)`에
복합 UNIQUE 제약조건을 적용한다.

### 데이터 영속성

H2 File Mode를 사용하여 서버 재시작 이후에도 데이터를 유지한다.

> 본 ERD는 JPA 엔티티 매핑을 기준으로 작성되었다.
> Hibernate가 생성한 실제 물리 스키마와 세부 타입 및 제약조건에
> 차이가 있을 수 있다.
