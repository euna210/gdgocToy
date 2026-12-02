# gdgocToy

## API 명세 (프론트 기준 초안)

### 공통 규칙

- Base URL: `/api` (개발 중에는 프론트 dev 서버가 `localhost:8080`으로 프록시)
- 요청·응답: JSON, 필드 이름은 camelCase
- 날짜: ISO 8601 (예: `2026-12-31T18:00:00`)
- 에러: HTTP 상태 코드 + `{ "message": "사용자에게 보여줄 문구" }`
  - `400` 입력 오류 · `404` 없음 · `422` 공고 내용을 읽을 수 없음 · `500` 서버 오류

### API 목록

| 기능 | 메서드 | 경로 | 요청 | 응답 |
| --- | --- | --- | --- | --- |
| 프로필 등록 | `POST` | `/api/profiles` | `UserProfile` | `UserProfile` |
| 내 프로필 조회 | `GET` | `/api/profiles/me` | - | `UserProfile` |
| 프로필 수정 | `PUT` | `/api/profiles/me` | `UserProfile` | `UserProfile` |
| 공고 목록 | `GET` | `/api/postings` | `?keyword=&type=&tag=&sort=deadline` | `Posting[]` |
| 공고 상세 | `GET` | `/api/postings/{id}` | - | `Posting` |
| 맞춤 추천 | `GET` | `/api/recommendations` | - | `Recommendation[]` |
| URL 분석 | `POST` | `/api/analysis/url` | `{ "url": "..." }` | `AnalysisResult` |
| PDF 분석 | `POST` | `/api/analysis/pdf` | `multipart/form-data`, 필드명 `file` | `AnalysisResult` |
| 텍스트 분석 | `POST` | `/api/analysis/text` | `{ "text": "..." }` | `AnalysisResult` |

> 스크랩·캘린더 API는 3주차에 정할 예정

### 데이터 형식

#### UserProfile

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `grade` | number | 학년 `1`~`4` |
| `major` | string | 전공 |
| `interests` | string[] | 관심 분야 (1개 이상) |
| `preferredTypes` | string[] | 희망 공고 유형 (선택) |
| `activities` | string | 수상/활동 이력 (선택) |

#### Posting

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | number | 공고 ID |
| `type` | string | `공모전` / `인턴십` / `장학금` / `대외활동` |
| `title` | string | 제목 |
| `host` | string | 주최 |
| `summary` | string | 한 줄 설명 |
| `applyStart` | string \| null | 접수 시작일 |
| `applyEnd` | string \| null | 마감일 (`deadlineType`이 `date`일 때만) |
| `deadlineType` | string | `date` / `always`(상시) / `undecided`(미정) |
| `link` | string | 공고 원문 URL |
| `tags` | string[] | `IT/개발` / `디자인` / `마케팅` / `경영` / `공학` |
| `mode` | string | `온라인` / `오프라인` / `온·오프라인` |
| `unit` | string | `개인` / `팀` / `개인/팀` |
| `details.eligibility` | object | `grade`, `major`, `education` (지원 자격) |
| `details.preferences` | string[] | 우대 조건 |
| `details.documents` | string[] | 제출 서류 |
| `details.benefits` | string[] | 혜택 |
| `details.activityPeriod` | string | 활동 기간 (선택) |

#### Recommendation

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `posting` | Posting | 추천 공고 |
| `score` | number | 추천 점수 `0`~`1` |
| `fit.status` | string | `eligible`(지원 가능) / `partial`(일부 부족) |
| `fit.met` | string[] | 충족한 조건 |
| `fit.unmet` | string[] | 부족한 조건 |
| `reason` | string | 추천 이유 (선택) |

#### AnalysisResult

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `posting` | Posting | 분석된 공고 (`id` 없음) |
| `strategy` | string[] | AI 지원 전략 · 체크리스트 |
