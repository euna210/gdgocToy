// AI팀 "공고 JSON 스키마" + Figma 디자인에 나온 항목 기준.
// 백엔드 API 명세가 나오면 필드명(camel/snake)을 다시 확인하세요.

export const POSTING_TYPES = ['공모전', '인턴십', '장학금', '대외활동'] as const;
export type PostingType = (typeof POSTING_TYPES)[number];

export const CATEGORIES = ['IT/개발', '디자인', '마케팅', '경영', '공학'] as const;
export type Category = (typeof CATEGORIES)[number];

/** 날짜: 마감일 있음 / 상시: 상시모집 / 미정: 마감일 미정 */
export type DeadlineType = 'date' | 'always' | 'undecided';

/** 카드 하단 속성 태그 (디자인: 참여형태 / 참여단위) */
export type ParticipationMode = '온라인' | '오프라인' | '온·오프라인';
export type ParticipationUnit = '개인' | '팀' | '개인/팀';

/** 상세 화면 "지원 자격" 박스 (학년 / 전공 / 학력) */
export interface Eligibility {
  grade: string; // 표시용: "3학년 이상", "제한 없음"
  minGrade?: number; // 판정용
  major: string; // 표시용: "제한 없음", "이공계열"
  majors?: string[]; // 판정용 (비어 있으면 제한 없음)
  education: string; // "대학(원)생"
}

export interface PostingDetails {
  eligibility: Eligibility;
  preferences: string[]; // 우대 조건
  documents: string[]; // 제출 서류
  benefits: string[]; // 혜택
  activityPeriod?: string; // 활동 기간
}

export interface Posting {
  id: number;
  type: PostingType;
  title: string;
  host: string; // 주최
  summary: string; // 한 줄 설명
  applyStart: string | null; // ISO
  applyEnd: string | null; // ISO (시간 포함), deadlineType 이 date 일 때만
  deadlineType: DeadlineType;
  link: string;
  tags: Category[];
  mode?: ParticipationMode;
  unit?: ParticipationUnit;
  details: PostingDetails;
}

/** 공고 분석 결과: 저장 전이라 id 가 없음 */
export type AnalyzedPosting = Omit<Posting, 'id'>;

export type SortKey = 'deadline' | 'latest';

export interface PostingQuery {
  keyword?: string;
  type?: PostingType;
  tag?: Category;
  sort?: SortKey;
}
