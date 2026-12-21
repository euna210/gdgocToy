import type { Posting } from './posting';

/** "지원 가능 여부": 지원 가능 / 일부 부족 */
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
  reason?: string | null; // AI 추천 이유
}

export interface AnalysisResult {
  posting: Posting; // DB 저장 후 id 포함
  strategy: string[]; // AI 지원 전략 · 체크리스트 (미구현 시 [])
}

export interface ScrapResult {
  postingId: number;
  scrapped: boolean;
  scheduleRegistered: boolean;
}

export interface Schedule {
  id: number;
  postingId: number;
  title: string;
  date: string; // YYYY-MM-DD
}
