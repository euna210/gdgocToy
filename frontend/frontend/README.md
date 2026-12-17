# 공고 추천 서비스 – 프론트엔드 (1~2주차)

React + Vite + TypeScript · React Router · Zustand · axios · CSS Modules

## 실행

```bash
npm install
cp .env.example .env   # VITE_USE_MOCK=true 면 백엔드 없이 mock 데이터로 동작
npm run dev            # http://localhost:5173
```

백엔드 연동 시 `.env`의 `VITE_USE_MOCK=false` 로 바꾸면 `/api` 요청이 `localhost:8080`(Spring Boot)으로 프록시됩니다.

## 작업 순서 (이 순서대로 커밋하면 됨)

### 1주차
| # | 작업 | 파일 |
|---|------|------|
| 1 | 프로젝트 세팅 (Vite, TS, 린트, 포맷) | `package.json`, `vite.config.ts`, `tsconfig.json`, `eslint.config.js`, `.prettierrc` |
| 2 | 데이터 타입 정의 (AI팀 스키마 기준) | `src/types/*` |
| 3 | 디자인 토큰 (컬러·폰트 확정되면 여기만 수정) | `src/styles/tokens.css`, `global.css` |
| 4 | 기본 컴포넌트: 버튼, 카드, 태그, 모달, 입력창 + 상태 화면 | `src/components/common/*` |
| 5 | 공통 레이아웃 (헤더, 네비) + 라우터 (화면 7개) | `src/layouts/AppLayout.tsx`, `src/App.tsx` |
| 6 | mock 데이터 | `src/mocks/postings.ts` |
| 7 | 사용자 정보 입력 화면 | `src/pages/OnboardingPage.tsx`, `src/store/profileStore.ts` |
| 8 | 공고 목록 화면 | `src/pages/PostingListPage.tsx`, `src/components/posting/PostingCard.tsx` |

### 2주차
| # | 작업 | 파일 |
|---|------|------|
| 9 | 마감일 표시 규칙 (D-day / 상시 / 미정) | `src/utils/deadline.ts` |
| 10 | 유형·태그·마감 뱃지 컴포넌트 | `src/components/posting/Badges.tsx` |
| 11 | API 호출 모듈 (axios 인스턴스, 토큰, 공통 에러) | `src/api/client.ts`, `src/hooks/useAsync.ts` |
| 12 | 공고 상세 화면 | `src/pages/PostingDetailPage.tsx`, `src/components/posting/PostingDetailParts.tsx` |
| 13 | 공고 분석 화면 (URL/PDF/텍스트 → 로딩 → 결과) | `src/pages/AnalysisPage.tsx`, `src/api/analysis.ts` |
| 14 | 맞춤 추천 화면 (지원 가능 여부 + 추천 이유) | `src/pages/RecommendPage.tsx`, `src/api/recommend.ts`, `src/utils/fit.ts` |
| 15 | 백엔드 API 연동 (프로필, 공고 조회) | `src/api/profile.ts`, `src/api/postings.ts` |

## Figma 디자인 반영 (디자인 (작업 중) 섹션 기준)
| Figma 프레임 | 화면 |
|---|---|
| 1. 정보 입력 | `OnboardingPage` — 파란 헤더, 3단 카드, 필수값 없으면 버튼 비활성 |
| 2. 랜딩페이지 | `PostingListPage` — 오늘의 AI 추천 · 내 정보/마감 임박 TOP 3 · 분야 탭 · 유형 칩 · 정렬 · 8개씩 더보기 |
| 3. 맞춤추천 | `RecommendPage` — 3열 카드, 지원 가능/일부 부족, 추천 이유 |
| 4. 공고 상세 | `PostingDetailPage` — 지원 자격 박스, 지원 가능 여부, D-day 패널, AI 지원 전략 |
| 5. 공고 분석 | `AnalysisPage` — 히어로 입력창 + 결과 (접수 시작일 박스 포함) |
| 헤더 / 컴포넌트 | `AppLayout`, `components/common/*` |

컬러·폰트 크기는 Figma Variables 값을 `src/styles/tokens.css` 에 그대로 옮겼습니다.

## 디자인 반영하면서 남은 것
- **아이콘**: Figma 에셋을 내려받지 못해 `components/common/Icons.tsx` 에 비슷하게 그려둠 → Figma 에서 SVG export 후 교체
- **로고·톱니 번호 뱃지**: 로고는 사각형, 정보 입력 번호 뱃지는 원으로 대체 → 에셋 나오면 교체
- **공고 상세 화면 유지 여부**: 디자이너 메모 — 카드 클릭 시 상세 대신 원문으로 보내자는 제안 있음. 팀 결정 필요
- **새 데이터 항목**: 한 줄 설명(summary), 참여형태(온라인/오프라인), 참여단위(개인/팀), 지원 자격(학년/전공/학력), 지원 가능 여부, AI 지원 전략 → 백엔드·AI팀 스키마에 추가 요청 필요
- **반응형 안 함 (팀 결정)**: 1440 디자인 기준 데스크톱 고정. `body { min-width: 1280px }` 이라 창이 더 좁으면 가로 스크롤
- **텍스트 입력**: 디자인엔 URL/PDF만 보이지만 계획표에 있어서 전환 버튼에 "텍스트 입력"도 넣어둠

## 팀과 맞춰야 할 것
- **API 경로·필드명**: `src/api/*` 의 경로와 `src/types/*` 필드명(camelCase)은 백엔드 API 명세가 나오면 맞추기
- **공고 분석 요청 경로**: 백엔드 경유인지 AI 서버(8001) 직접 호출인지 협의 결과대로 `src/api/analysis.ts` 수정
- **인증 방식**: 지금은 `Authorization: Bearer <token>` 가정
- **내정보·캘린더**: 디자인 확정 전이라 자리만 잡아둠 (캘린더 등록 데이터는 `store/calendarStore.ts` 에 쌓이는 중)

## 브랜치 전략 (예시)
- `main`: 배포 / `develop`: 통합 / `feat/front-<기능>`: 기능 작업 → develop 으로 PR
- 커밋 예: `feat: 공고 목록 필터 추가`, `fix: D-day 계산 오류 수정`
