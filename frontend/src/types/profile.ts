// 디자인 "1. 정보 입력" 화면 기준: 학년·전공 / 관심 분야 / 희망 공고 유형·수상/활동 이력
import type { Category, PostingType } from './posting';

export const GRADES = [1, 2, 3, 4] as const;
export type Grade = (typeof GRADES)[number];

export interface UserProfile {
  grade: Grade;
  major: string;
  interests: Category[]; // 필수, 복수 선택
  preferredTypes: PostingType[]; // 선택
  activities: string; // 선택, 자유 입력 (예: 교내 해커톤 참가, 프로젝트 2개)
}
