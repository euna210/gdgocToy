import type { AnalyzedPosting, Posting } from './posting';

/** 디자인의 "지원 가능 여부": 지원 가능 / 일부 부족 */
export type FitStatus = 'eligible' | 'partial';

export interface Fit {
  status: FitStatus;
  met: string[]; // 충족한 조건
  unmet: string[]; // 부족한 조건
}

export interface Recommendation {
  posting: Posting;
  score: number; // 0~1
  fit: Fit;
  reason?: string; // LLM 재랭킹 후 들어올 추천 이유
}

export interface AnalysisResult {
  posting: AnalyzedPosting;
  strategy: string[]; // AI 지원 전략 · 체크리스트
}
