# gdgocToy

## API 명세

### 공통 규칙

- Base URL: `/api` (개발 중에는 프론트 dev 서버가 `localhost:8080`으로 프록시)
- 요청·응답: JSON, 필드 이름은 camelCase
- 날짜: `YYYY-MM-DD` (예: `2026-12-31`)
- 일시: ISO 8601 (예: `2026-12-31T18:00:00`)
- 확인되지 않은 단일 값은 `null`, 배열은 `[]`로 반환
- 에러: HTTP 상태 코드 + `{ "message": "사용자에게 보여줄 문구" }`
  - `400` 입력 오류 · `404` 없음 · `422` 공고 내용을 읽을 수 없음 · `500` 서버 오류 · `503` AI 서비스 일시 오류

### API 목록

| 기능 | 메서드 | 경로 | 요청 | 응답 |
| --- | --- | --- | --- | --- |
| 프로필 등록 | `POST` | `/api/profiles` | `UserProfile` | `UserProfile` |
| 내 프로필 조회 | `GET` | `/api/profiles/me` | - | `UserProfile` |
| 프로필 수정 | `PUT` | `/api/profiles/me` | `UserProfile` | `UserProfile` |
| 공고 목록 | `GET` | `/api/postings` | `?keyword=&type=&tag=&sort=deadline` | `Posting[]` |
| 공고 상세 | `GET` | `/api/postings/{id}` | - | `Posting` |
| 맞춤 추천 | `GET` | `/api/recommendations` | `?type=` (선택) | `Recommendation[]` |
| URL 분석 | `POST` | `/api/analysis/url` | `{ "url": "..." }` | `AnalysisResult` |
| PDF 분석 | `POST` | `/api/analysis/pdf` | `multipart/form-data`, 필드명 `file` | `AnalysisResult` |
| 텍스트 분석 | `POST` | `/api/analysis/text` | `{ "text": "..." }` | `AnalysisResult` |
| 스크랩 목록 | `GET` | `/api/scraps` | - | `Posting[]` |
| 스크랩 등록 | `POST` | `/api/scraps/{postingId}` | - | `ScrapResult` |
| 스크랩 취소 | `DELETE` | `/api/scraps/{postingId}` | - | `204 No Content` |
| 일정 목록 | `GET` | `/api/schedules` | `?year=2026&month=12` | `Schedule[]` |
| 일정 등록 | `POST` | `/api/schedules` | `{ "postingId": 1 }` | `Schedule` |
| 일정 삭제 | `DELETE` | `/api/schedules/{id}` | - | `204 No Content` |

### 데이터 형식

#### UserProfile

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `grade` | number | 학년 `1`~`4` |
| `major` | string | 전공 |
| `interests` | string[] | 관심 분야 (1개 이상, 공고 tags와 동일한 분류) |
| 'interestKeywords' | string[] | 세부 관심 키워드 (선택, 자유 입력, 예: ["백엔드 개발", "마케팅"]) |
| `preferredTypes` | string[] | 희망 공고 유형 (선택) |
| `activities` | string \| null | 수상/활동 이력 (선택) |

#### Posting

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | number | 공고 ID |
| `type` | string | `공모전` / `인턴십` / `장학금` / `대외활동` |
| `title` | string | 제목 |
| `organizer` | string \| null | 주최 |
| `summary` | string \| null | 공고 요약 |
| `applyStart` | string \| null | 접수 시작일 |
| `deadline` | string \| null | 마감일 (`deadlineType`이 `날짜`일 때만) |
| `deadlineType` | string | `날짜` / `상시` / `미정` |
| `deadlineNote` | string \| null | 마감 시간 등 추가 정보 |
| `link` | string \| null | 공고 원문 URL |
| `imageUrl` | string \| null | 공고 이미지 URL |
| `tags` | string[] | `IT/개발` / `디자인` / `마케팅` / `경영/창업` / `공학` / `인문/사회` / `예술/콘텐츠` / `기타` |
| `mode` | string \| null | `온라인` / `오프라인` / `혼합` |
| `participation` | string \| null | `개인` / `팀` / `둘다` |
| `targetGroup` | string \| null | 지원 대상 |
| `eligibilityText` | string[] | 지원 자격 |
| `minGrade` | number \| null | 최소 학년 |
| `maxGrade` | number \| null | 최대 학년 |
| `allowedMajors` | string[] | 지원 가능 전공 |
| `preferred` | string[] | 우대 조건 |
| `requiredDocuments` | string[] | 제출 서류 |
| `benefits` | string \| null | 혜택 |
| `activityPeriod` | string \| null | 활동 기간 |
| `extra` | object \| null | 공고 유형별 추가 정보 |
| `createdAt` | string | 서비스 등록 일시 |
| `scrapped` | boolean | 현재 사용자의 스크랩 여부 |

#### Extra

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `prizeDetail` | string | 시상 내역 |
| `theme` | string | 공모 주제 |
| `workLocation` | string | 근무 장소 |
| `workSchedule` | string | 근무 일정 |
| `pay` | string | 급여 |
| `amount` | string | 장학금액 |
| `selectionCount` | number | 선발 인원 |
| `gpaRequirement` | string | 학점 조건 |

> extra는 해당 공고에 존재하는 필드만 반환

#### Recommendation

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `posting` | Posting | 추천 공고 |
| `score` | number | 추천 점수 `0`~`1` |
| `fit.status` | string | `eligible`(지원 가능) / `partial`(일부 부족) |
| `fit.met` | string[] | 충족한 조건 |
| `fit.unmet` | string[] | 부족한 조건 |
| `reason` | string | 추천 이유 (선택) |

> 추천 결과의 세부 형식은 AI2와 협의 후 확정

#### AnalysisResult

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `posting` | Posting | 분석된 공고 (DB 저장 후 ID 포함) |
| `strategy` | string[] | AI 지원 전략 · 체크리스트 (선택 기능) |

#### ScrapResult

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `postingId` | number | 공고 ID |
| `scrapped` | boolean | 스크랩 여부 |
| `scheduleRegistered` | boolean | 일정 등록 여부 |

#### Schedule

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | number | 일정 ID |
| `postingId` | number | 연결된 공고 ID |
| `title` | string | 일정 제목 |
| `date` | string | 일정 날짜 |

### 참고 사항

- 공고 정렬: `deadline`(마감 임박순) / `latest`(최신 등록순, createdAt 기준)
- 분석 성공 시 공고를 DB에 저장하여 상세 조회, 스크랩 및 일정 등록에 활용
- 지원 전략 미구현 시 `strategy: []` 반환
- 스크랩 시 마감일 자동 일정 등록 (상시·미정 공고 제외)
- 스크랩 및 일정 중복 등록 방지
- 일정은 공고 제목과 마감일을 기준으로 생성
- 마감된 공고 및 필수 지원 자격 미충족 공고는 추천 대상에서 제외

### 추가 협의 사항

- 사용자 식별 및 인증 방식
- 공고 상세의 지원 가능 여부 반환 형식
- AI2 추천 결과 형식
- 분석된 공고의 접근 범위
- 스크랩 취소 시 자동 등록된 일정의 삭제 여부
- 공고 목록 더보기 구현 방식
- AI1의 participation, max_grade 반영 및 허용 값 확인
