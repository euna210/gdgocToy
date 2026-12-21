// 백엔드 README "UserProfile" 스키마 기준
import type { Category, PostingType } from './posting';

export const GRADES = [1, 2, 3, 4] as const;
export type Grade = (typeof GRADES)[number];

export const MAX_KEYWORDS = 5;

/** 등록·수정 요청 본문 (id 제외) */
export interface ProfileInput {
  grade: Grade;
  major: string;
  interests: Category[]; // 필수, 복수 선택
  interestKeywords: string[]; // 선택, 최대 5개
  preferredTypes: PostingType[]; // 선택
  activities: string | null; // 선택, 자유 입력
}

/** 서버 응답: 서버가 발급한 UUID 포함 */
export interface UserProfile extends ProfileInput {
  id: string;
  teamPreference?: string | null;
  modePreference?: string | null;
}
