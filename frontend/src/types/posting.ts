// 백엔드 README "Posting" 스키마 기준 (평면 구조, camelCase)

export const POSTING_TYPES = ['공모전', '인턴십', '장학금', '대외활동'] as const;
export type PostingType = (typeof POSTING_TYPES)[number];

export const CATEGORIES = [
  'IT/개발',
  '디자인',
  '마케팅',
  '경영/창업',
  '공학',
  '인문/사회',
  '예술/콘텐츠',
  '기타',
] as const;
export type Category = (typeof CATEGORIES)[number];

/** 날짜: 마감일 있음 / 상시: 상시모집 / 미정: 마감일 미정 */
export type DeadlineType = '날짜' | '상시' | '미정';

/** 진행 방식 / 참가 형태 */
export type PostingMode = '온라인' | '오프라인' | '혼합';
export type Participation = '개인' | '팀' | '둘다';

/** 유형별 추가 정보 (해당 공고에 있는 필드만 내려옴) */
export interface PostingExtra {
  prizeDetail?: string;
  theme?: string;
  workLocation?: string;
  workSchedule?: string;
  pay?: string;
  amount?: string;
  selectionCount?: number;
  gpaRequirement?: string;
}

export interface Posting {
  id: number;
  type: PostingType;
  title: string;
  organizer: string | null;
  summary: string | null;
  applyStart: string | null; // YYYY-MM-DD
  deadline: string | null; // YYYY-MM-DD, deadlineType 이 '날짜'일 때만
  deadlineType: DeadlineType;
  deadlineNote: string | null; // 마감 시간 등
  link: string | null;
  imageUrl: string | null;
  tags: Category[];
  mode: PostingMode | null;
  participation: Participation | null;
  targetGroup: string | null;
  eligibilityText: string[];
  minGrade: number | null;
  maxGrade: number | null;
  allowedMajors: string[];
  preferred: string[];
  requiredDocuments: string[];
  benefits: string | null;
  activityPeriod: string | null;
  extra: PostingExtra | null;
  createdAt: string;
  scrapped: boolean;
}

/** 분석 결과도 DB 저장 후 id 가 포함되어 내려오므로 Posting 과 같음 */
export type AnalyzedPosting = Posting;

export type SortKey = 'deadline' | 'latest';

export interface PostingQuery {
  keyword?: string;
  type?: PostingType;
  tag?: Category;
  sort?: SortKey;
}
