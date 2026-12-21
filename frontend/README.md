# fitcok – 프론트엔드

대학생이 장학금·공모전·대외활동·인턴십을 여러 사이트에서 일일이 찾지 않도록, **내 학년·전공·관심 분야에 맞는 공고를 AI가 분석·추천**해 주는 웹 서비스의 프론트엔드입니다.

**기술 스택**: React 18 · TypeScript · Vite · React Router · Zustand · axios · CSS Modules

## 실행 방법

백엔드(8080)·AI1(8001)·AI2(8002)를 먼저 실행한 뒤 (루트 README 참고):

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev        # http://localhost:5173
```

`.env`

```dotenv
VITE_USE_MOCK=false   # true 면 백엔드 없이 mock 데이터로 화면만 확인
VITE_API_BASE_URL=/api
```

개발 서버는 `/api` 요청을 `http://localhost:8080`(Spring Boot)으로 프록시합니다 (`vite.config.ts`).

## 화면 구성

| 경로 | 화면 | 주요 기능 |
| --- | --- | --- |
| `/onboarding` | 사용자 정보 입력 | 학년·전공·관심 분야(필수), 세부 키워드(최대 5개)·희망 유형·활동 이력(선택). 최초 등록은 POST, 수정은 PUT |
| `/` | 메인 공고 목록 | 오늘의 AI 추천 3개, 내 정보 요약, 마감 임박 TOP 3, 검색·분야 탭·유형 필터·정렬, 8개씩 더보기 |
| `/postings/:id` | 공고 상세 | 지원 자격·우대 조건·제출 서류·혜택, 내 프로필 기준 지원 가능 여부, D-day, 캘린더 등록 |
| `/analysis` | 공고 분석 | URL / PDF / 텍스트 입력 → AI 분석 결과를 공고 형식으로 표시, 스크랩·캘린더 등록 |
| `/recommend` | 맞춤 추천 | 추천 카드 + 지원 가능 여부 + AI 추천 이유, 유형 필터 |
| `/me` | 내 정보 | 프로필 확인·수정, 스크랩한 공고 목록 |
| `/calendar` | 캘린더 | 스크랩한 공고의 마감일을 월별로 표시, 일정 클릭 시 상세 이동, 일정 삭제 |

공통: 헤더·네비게이션, 로딩(스켈레톤)·빈 상태·에러(다시 시도) 화면, 토스트 알림

## 연동 API (15개)

| 기능 | 메서드 | 경로 | 사용 위치 |
| --- | --- | --- | --- |
| 프로필 등록 | POST | `/api/profiles` | 정보 입력 |
| 프로필 수정 | PUT | `/api/profiles/me` | 정보 입력(수정) |
| 공고 목록·검색·필터·정렬 | GET | `/api/postings` | 메인 |
| 공고 상세 | GET | `/api/postings/{id}` | 공고 상세 |
| 맞춤 추천 | GET | `/api/recommendations` | 메인, 맞춤 추천 |
| URL 분석 | POST | `/api/analysis/url` | 공고 분석 |
| PDF 분석 | POST | `/api/analysis/pdf` | 공고 분석 |
| 텍스트 분석 | POST | `/api/analysis/text` | 공고 분석 |
| 스크랩 목록 | GET | `/api/scraps` | 내 정보 |
| 스크랩 등록 | POST | `/api/scraps/{postingId}` | 카드·상세·분석 결과의 ☆ |
| 스크랩 취소 | DELETE | `/api/scraps/{postingId}` | 카드·상세·분석 결과의 ☆ |
| 일정 목록 | GET | `/api/schedules?year=&month=` | 캘린더 |
| 일정 등록 | POST | `/api/schedules` | 상세·분석 결과의 "캘린더에 마감일 등록" |
| 일정 삭제 | DELETE | `/api/schedules/{id}` | 캘린더 |
| 내 프로필 조회 | GET | `/api/profiles/me` | (`api/profile.ts`) |

## 주요 구현 내용

- **UUID 기반 사용자 식별**: 로그인 대신 최초 프로필 등록 시 서버가 발급한 UUID를 localStorage(Zustand persist)에 저장하고, axios 인터셉터에서 모든 요청에 `X-User-Id` 헤더로 전달 (`api/client.ts`, `store/profileStore.ts`)
- **공통 에러 처리**: 응답 에러를 `ApiError`로 통일해 서버 메시지(`{ message }`)를 화면에 그대로 표시. 저장된 사용자가 서버에 없으면 프로필을 초기화해 정보 입력 화면으로 이동
- **마감일 표시 규칙**: `deadlineType`이 `날짜`면 D-day(5일 이내 빨강), `상시`·`미정`은 별도 문구, 지난 공고는 "마감" (`utils/deadline.ts`)
- **지원 가능 여부**: 추천 API의 `fit`을 사용하고, 상세·분석 화면에서는 프로필의 학년·전공을 공고의 `minGrade`·`maxGrade`·`allowedMajors`와 비교해 계산 (`utils/fit.ts`)
- **스크랩 + 자동 일정 등록**: ☆ 클릭 시 서버에 스크랩하고, 응답의 `scheduleRegistered`로 캘린더 자동 등록 여부를 토스트로 안내. 낙관적 업데이트 후 실패 시 되돌림 (`components/posting/Badges.tsx`)
- **AI 분석 대기 처리**: 분석·추천 요청은 timeout을 길게 잡고 로딩 문구 표시, 422(본문을 읽을 수 없음) 등은 안내 메시지 + 다시 시도
- **mock 모드**: `VITE_USE_MOCK=true`면 모든 API가 `src/mocks`의 데이터로 동작해 백엔드 없이 화면 확인 가능

## 디자인 반영

- Figma `디자인` 섹션(1. 정보 입력 ~ 7. 내정보, 토스트, 빈 상태)을 기준으로 화면을 구현했습니다.
- 색·글꼴 크기는 Figma Variables 값을 `src/styles/tokens.css`에 옮겼습니다.
- 로고·일러스트(`Illust/*`)·번호 뱃지·배경 장식은 Figma에서 SVG로 내보내 `src/assets/figma/`에 넣었습니다.
- 공고 상세는 Figma "5. 공고 분석" 결과 영역과 같은 레이아웃(공고 카드 + 지원 가능 여부 + AI 지원 전략·제출 체크리스트)을 씁니다.

## 폴더 구조

```
src/
├─ assets/       # Figma에서 내보낸 로고·일러스트 SVG
├─ api/          # axios 인스턴스 + API 함수 (postings, profile, recommend, analysis, scraps, schedules)
├─ components/   # common(버튼·카드·태그·입력·상태화면·토스트), posting(카드·뱃지·상세 블록)
├─ hooks/        # useAsync(로딩/에러/재시도), useAddToCalendar
├─ layouts/      # 헤더·네비 공통 레이아웃
├─ mocks/        # mock 공고 데이터
├─ pages/        # 화면 7개
├─ store/        # Zustand (프로필, 스크랩 상태)
├─ styles/       # Figma Variables 기반 디자인 토큰
├─ types/        # Posting, UserProfile, Recommendation 등 (백엔드 README 스키마 기준)
└─ utils/        # 마감일·지원 가능 여부 계산
```
