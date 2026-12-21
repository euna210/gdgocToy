
# System Architecture

## 시스템 구성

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

## 구성 요소

| Component | Technology | Role |
|---|---|---|
| Frontend | React, TypeScript, Vite, Axios | 사용자 인터페이스 및 API 호출 |
| Backend | Java 21, Spring Boot, Gradle | REST API, 비즈니스 로직, 데이터 관리 및 AI 서버 연동 |
| Database | H2, Spring Data JPA, Hibernate | 공고, 사용자 프로필, 스크랩, 일정 저장 |
| AI1 | Python, FastAPI, Gemini | 공고 정보 추출 및 구조화 |
| AI2 | Python, FastAPI | 사용자 맞춤형 공고 추천 |

## 주요 데이터 흐름

### 공고 분석

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant BE as Backend
    participant AI1 as AI1
    participant DB as H2

    FE->>BE: URL / PDF / 텍스트 분석 요청
    opt PDF 입력
        BE->>BE: PDF 텍스트 추출
    end
    BE->>AI1: POST /analyze
    AI1-->>BE: 구조화된 공고 데이터
    BE->>BE: 응답 검증 및 엔티티 변환
    BE->>DB: 공고 저장
    DB-->>BE: 저장된 공고
    BE-->>FE: 분석 결과 반환
```

URL과 텍스트는 AI1 서버에 JSON 형태로 전달한다.
PDF는 백엔드에서 Apache PDFBox를 이용해 텍스트를 추출한 후
AI1 서버에 전달한다.

분석 결과는 공고 엔티티로 변환하여 데이터베이스에 저장한다.

### 맞춤형 공고 추천

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant BE as Backend
    participant DB as H2
    participant AI2 as AI2

    FE->>BE: 사용자 맞춤 추천 요청
    BE->>DB: 사용자 프로필 및 공고 조회
    DB-->>BE: 프로필, 공고, 스크랩 정보
    BE->>AI2: POST /recommend
    AI2-->>BE: 추천 공고 및 평가 결과
    BE->>BE: 요청 유형에 따른 결과 필터링
    BE-->>FE: 맞춤 추천 결과 반환
```

사용자 프로필과 공고 목록을 기반으로 AI2 서버에서 추천 결과를 생성한다.
스크랩 여부를 공고 데이터에 포함하며, 추천 요청 시 최대 20개의
결과를 요청한다.

추천 결과는 별도의 테이블에 저장하지 않고 응답으로 반환한다.

## 서버 간 통신

- Frontend와 Backend는 REST API로 통신한다.
- 로컬 개발 환경에서는 Vite Proxy를 통해 `/api` 요청을 Backend로 전달한다.
- Backend는 Spring RestClient를 사용하여 AI1 및 AI2 서버와 통신한다.
- AI 서버 주소는 환경변수를 통해 변경할 수 있다.

| Environment Variable | Default |
|---|---|
| AI1_BASE_URL | http://localhost:8001 |
| AI2_BASE_URL | http://localhost:8002 |

## 데이터베이스

H2 File Mode를 사용하여 로컬 실행 환경에서 데이터 영속성을 확보한다.

상세 데이터베이스 구조는 [ERD](./erd.md)를 참고한다.
