<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/fitcokLogo_dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/fitcokLogo_light.svg">
  <img src="./docs/assets/fitcokLogo_light.svg" alt="fitcok" width="120" />
</picture>

**대학생을 위한 AI 맞춤형 공고 탐색 플랫폼**

탐색부터 분석, 추천, 일정 관리까지.

<br>

![Java](https://img.shields.io/badge/Java-21-ED8B00?style=flat-square)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-4285F4?style=flat-square&logo=googlegemini&logoColor=white)

GDGoC Toy Project · Team 9

</div>

---

## 프로젝트 소개

fitcok은 대학생이 자신에게 적합한 공고를 탐색하고,
지원 자격과 조건을 파악할 수 있도록 돕는 AI 기반 서비스입니다.

여러 플랫폼에 흩어진 공모전, 인턴십, 장학금, 대외활동 정보를
한곳에서 확인하고, 개인 프로필을 기반으로 맞춤형 공고를 추천받을 수 있습니다.

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 공고 탐색 | 공고 유형별 필터링, 키워드 검색 및 마감일순 정렬 |
| 맞춤 추천 | 학년, 전공, 관심 분야, 활동 이력 및 스크랩 기반 공고 추천 |
| AI 공고 분석 | URL 및 PDF 기반 공고 정보 구조화와 지원 조건 확인 |
| 스크랩 | 관심 있는 공고 저장 및 관리 |
| 마감 캘린더 | 스크랩한 공고의 유효한 마감일 자동 등록 및 일정 관리 |
| 사용자 프로필 | 개인 정보 및 관심 분야 등록·수정 |

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Backend | Java 21, Spring Boot, Spring Data JPA, Gradle |
| Database | H2 File Database |
| AI Analysis | Python, FastAPI, Gemini |
| AI Recommendation | Python, FastAPI, Gemini |
| Design | Figma |
| Collaboration | Git, GitHub |

## 시스템 아키텍처

프론트엔드, 백엔드, AI 분석 및 AI 추천 서버를 분리하여
각 서비스의 역할과 책임을 구분했습니다.

백엔드는 REST API를 통해 프론트엔드와 통신하며,
AI 서버 연동 및 데이터 저장·관리를 담당합니다.

```mermaid
flowchart TD
    U["User / Web Browser"]
    FE["Frontend<br/>React · TypeScript · Vite<br/>Port 5173"]
    BE["Backend<br/>Java 21 · Spring Boot<br/>Port 8080"]
    DB[("H2 Database<br/>File Mode")]
    AI1["AI1 · 공고 분석<br/>Python · FastAPI<br/>Port 8001"]
    AI2["AI2 · 맞춤 추천<br/>Python · FastAPI<br/>Port 8002"]
    GEMINI["Google Gemini API"]

    U <-->|Web UI| FE
    FE <-->|REST API / Vite Proxy| BE
    BE <-->|Spring Data JPA| DB
    BE <-->|POST /analyze| AI1
    BE <-->|POST /recommend| AI2
    AI1 <-->|Real Mode| GEMINI
    AI2 -.->|Optional LLM| GEMINI
```

[시스템 아키텍처 및 데이터 흐름](./docs/architecture.md)

## ERD

사용자 프로필, 공고, 스크랩, 캘린더 일정을 중심으로
데이터베이스를 설계했습니다.

```mermaid
erDiagram
    USER_PROFILES ||--o{ SCRAPS : scraps
    POSTINGS ||--o{ SCRAPS : referenced_by
    USER_PROFILES ||--o{ SCHEDULES : manages
    POSTINGS ||--o{ SCHEDULES : referenced_by
```

[상세 ERD 및 데이터 모델](./docs/erd.md)

## 프로젝트 구조

```text
gdgocToy/
├── frontend/       # React 프론트엔드
├── backend/        # Spring Boot 백엔드
├── ai1/            # AI 공고 분석 서버
├── ai2/            # AI 맞춤 추천 서버
├── docs/
│   ├── api.md
│   ├── architecture.md
│   └── erd.md
└── README.md
```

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
| AI2   | 8002 | FastAPI, Gemini        |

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

Spring Boot 기반의 15개 REST API를 제공합니다.

| 영역 | API 수 | 주요 기능 |
| --- | :---: | --- |
| Profile | 3 | 프로필 등록, 조회, 수정 |
| Posting | 2 | 공고 목록 및 상세 조회 |
| Recommendation | 1 | 사용자 맞춤 추천 |
| Analysis | 3 | URL, PDF, 텍스트 분석 |
| Scrap | 3 | 스크랩 조회, 등록, 취소 |
| Schedule | 3 | 일정 조회, 등록, 삭제 |
| **Total** | **15** | |

[REST API 상세 명세](./docs/api.md)

## 팀원 및 역할

| 역할 | GitHub |
| --- | --- |
| Planning & Design | [@yxcqw000](https://github.com/yxcqw000) |
| Frontend | [@Eunbeen-zoey](https://github.com/Eunbeen-zoey) |
| Backend | [@kimjuhi](https://github.com/kimjuhi) |
| AI Analysis | [@euna210](https://github.com/euna210) |
| AI Recommendation | [@lnye25](https://github.com/lnye25) |
