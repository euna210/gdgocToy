# gdgocToy

## 로컬 실행 방법

### 사전 설치 환경

- Java 21
- Python 3
- Node.js / npm

### 서버 구성

| 서버    | 포트   | 기술 스택                   |
| ----- | ---- | ----------------------- |
| 프론트엔드 | 5173 | React, TypeScript, Vite |
| 백엔드   | 8080 | Spring Boot, Gradle, H2 |
| AI1   | 8001 | FastAPI, Gemini         |
| AI2   | 8002 | FastAPI,  Gemini        |

### 백엔드

```powershell
cd backend
.\gradlew.bat bootRun
```

H2 File DB를 사용하며, 최초 실행 시 샘플 공고 데이터가 자동으로 등록됩니다.

### AI1                                                                                                                                                                                                           &#x20;

```powershell
cd ai1
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
Copy-Item .env.example .env
```

`.env` 설정

```dotenv
AI_MOCK=true
```

```powershell
uvicorn main:app --port 8001
```

실제 Gemini API 연동은 [AI1 README](./ai1/README.md)를 참고합니다.

### AI2

```powershell
cd ai2
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
```

로컬 테스트 환경에서는 TF-IDF 기반 추천을 사용합니다.

```powershell
$env:RECOMMENDER_BACKEND = "tfidf"
$env:RECOMMENDER_LLM = "none"
uvicorn api:app --port 8002
```

Gemini 재랭킹을 사용하려면 `.env` 파일을 만들고 `RECOMMENDER_LLM`을 `gemini`로 설정합니다.

```powershell
Copy-Item .env.example .env
```

`.env` 설정

```dotenv
GEMINI_API_KEY=발급받은키
GEMINI_MODEL=gemini-3.5-flash-lite
```

```powershell
$env:RECOMMENDER_BACKEND = "tfidf"
$env:RECOMMENDER_LLM = "gemini"
uvicorn api:app --port 8002
```

환경변수는 터미널을 새로 열 때마다 다시 설정하며, Gemini 키가 없거나 호출에 실패하면 규칙 기반 추천으로 자동 전환됩니다.

### 프론트엔드

```powershell
cd frontend
npm install
Copy-Item .env.example .env
```

`.env` 설정

```dotenv
VITE_USE_MOCK=false
VITE_API_BASE_URL=/api
```

```powershell
npm run dev
```

### 접속 및 실행 확인

각 서버를 프로젝트 루트 기준의 별도 터미널에서 실행합니다. 의존성 설치 및 `.env` 파일 복사는 최초 실행 시에만 진행합니다.

| 서버    | 접속 주소                                                                    |
| ----- | ------------------------------------------------------------------------ |
| 프론트엔드 | [http://localhost:5173](http://localhost:5173)                           |
| 백엔드   | [http://localhost:8080/api/postings](http://localhost:8080/api/postings) |
| AI1   | [http://localhost:8001/docs](http://localhost:8001/docs)                 |
| AI2   | [http://localhost:8002/docs](http://localhost:8002/docs)                 |


## API 명세

### 공통 규칙

- Base URL: `/api` (개발 중에는 프론트 dev 서버가 `localhost:8080`으로 프록시)
- 요청·응답: JSON, 필드 이름은 camelCase (PDF 업로드는 multipart/form-data)
- 날짜: `YYYY-MM-DD` (예: `2026-12-31`)
- 일시: ISO 8601 (예: `2026-12-31T18:00:00`)
- 확인되지 않은 단일 값은 `null`, 배열은 `[]`로 반환
- 에러: HTTP 상태 코드로 오류 유형을 구분하며, AI 분석·추천의 서비스 오류는 `message` 필드를 포함한 JSON으로 반환
- `400` 입력 오류 · `404` 없음 · `422` 공고 내용을 읽을 수 없음 · `500` 서버 오류 · `503` AI 서비스 일시 오류
- UUID는 사용자 식별 용도로 사용하며, 별도의 인증·인가 기능은 구현하지 않음

### API 목록

| 기능 | 메서드 | 경로 | 요청 | 응답 |
| --- | --- | --- | --- | --- |
| 프로필 등록 | `POST` | `/api/profiles` | `UserProfile` (id 제외) | `201` + `UserProfile` |
| 내 프로필 조회 | `GET` | `/api/profiles/me` | - | `UserProfile` |
| 프로필 수정 | `PUT` | `/api/profiles/me` | `UserProfile` (id 제외) | `UserProfile` |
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

### 사용자 식별

- 별도 회원가입·로그인 없이 UUID 기반으로 사용자를 구분
- 최초 프로필 등록(`POST /api/profiles`) 시 서버에서 UUID를 발급하고 응답의 `id`로 반환
- 프론트엔드는 발급받은 `id`를 localStorage에 저장
- 사용자별 API 요청 시 `X-User-Id` 헤더에 UUID 전달
- 적용 대상: 내 프로필 조회·수정, 맞춤 추천, 스크랩, 일정 API
- 사용자별 스크랩 여부가 필요한 공고 목록·상세 조회에도 해당 헤더 전달
- 사용자 식별이 필수인 API에서 헤더 누락 시 `400` 반환
- 잘못된 UUID 형식은 `400`, 존재하지 않는 사용자 ID는 `404` 반환
- 공고 목록·상세 조회에서 헤더를 생략하면 `scrapped: false` 반환
- 최초 프로필 등록 요청에는 해당 헤더가 필요하지 않음

### 데이터 형식

#### UserProfile

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | string | 사용자 UUID (서버 발급, 응답에 포함) |
| `grade` | number | 학년 `1`~`4` (필수) |
| `major` | string | 전공 (필수) |
| `interests` | string[] | 관심 분야 (1개 이상, 공고 tags와 동일한 분류, 필수) |
| `interestKeywords` | string[] | 세부 관심 키워드 (선택, 자유 입력, 최대 5개, 예: ["백엔드", "마케팅"]) |
| `preferredTypes` | string[] | 희망 공고 유형 (선택) |
| `activities` | string \| null | 수상/활동 이력 (선택) |
| `teamPreference` | string \| null | `팀` / `개인` / `무관` (선택) |
| `modePreference` | string \| null | `온라인` / `오프라인` / `무관` (선택) |

> 선택 항목은 요청 시 생략 가능하며, 미입력된 배열은 `[]`, 단일 값은 `null`로 반환
> 프로필 수정(PUT)은 전체 프로필 정보를 전달하는 방식
> teamPreference, modePreference는 현재 FE 입력 화면에서 사용하지 않아도 됨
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

> 사용자 프로필, 공고 목록 및 스크랩 정보를 기반으로 AI2 서버에서 추천 결과를 생성한다.

#### AnalysisResult

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `posting` | Posting | 분석된 공고 (DB 저장 후 ID 포함) |
| `strategy` | string[] | AI 지원 전략 (현재 버전에서는 빈 배열 반환) |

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
- 스크랩 시 유효한 마감일이 있는 공고는 캘린더에 자동 등록
- 상시·미정·마감일 누락·마감 종료 공고는 스크랩만 등록
- 스크랩 및 일정 중복 등록 방지
- 일정 제목은 `공고 제목 + 마감`, 일정 날짜는 공고 마감일을 기준으로 생성
- 스크랩 취소 시 기존 캘린더 일정 유지
- 캘린더 일정 삭제 시 기존 스크랩 유지
- 등록 가능한 마감일이 없는 공고의 일정 등록 요청은 `400` 반환
- 마감된 공고 및 필수 지원 자격 미충족 공고는 추천 대상에서 제외
- 키워드 검색은 공고 제목, 주최 기관, 요약을 대상으로 수행
- 마감 임박순 정렬은 모집 중인 공고, 상시·미정 등 마감일이 확정되지 않은 공고, 마감 종료 공고 순으로 표시
- 공고 목록은 전체 결과를 반환하며, 서버 측 페이지네이션은 적용하지 않음
- AI 분석을 통해 등록된 공고는 일반 공고와 동일하게 조회 가능
- AI1 응답의 snake_case 필드는 camelCase로 변환하며, participation의 `무관`은 `둘다`로 정규화
