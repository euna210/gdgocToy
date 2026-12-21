import type { DeadlineType } from '../types/posting';

export type DeadlineTone = 'urgent' | 'normal' | 'closed' | 'neutral';

export interface DeadlineInfo {
  label: string;
  tone: DeadlineTone;
}

const DAY = 1000 * 60 * 60 * 24;

/** 'YYYY-MM-DD' 를 한국 시간 기준 그 날 0시로 (new Date('2026-12-31') 은 UTC 로 해석돼서 직접 파싱) */
export function parseDate(ymd: string): Date {
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/**
 * 마감일 표시 규칙
 * - 날짜: D-day / D-n (5일 이내면 urgent = 빨강), 지났으면 "마감"
 * - 상시: "상시모집"
 * - 미정: "마감 미정"
 */
export function getDeadlineInfo(
  deadlineType: DeadlineType,
  deadline: string | null,
  now: Date = new Date(),
): DeadlineInfo {
  if (deadlineType === '상시') return { label: '상시모집', tone: 'neutral' };
  if (deadlineType === '미정' || !deadline) return { label: '마감 미정', tone: 'neutral' };

  const diff = Math.round((startOfDay(parseDate(deadline)) - startOfDay(now)) / DAY);
  if (diff < 0) return { label: '마감', tone: 'closed' };
  if (diff === 0) return { label: 'D-day', tone: 'urgent' };
  return { label: `D-${diff}`, tone: diff <= 5 ? 'urgent' : 'normal' };
}

export function isClosed(deadlineType: DeadlineType, deadline: string | null): boolean {
  return getDeadlineInfo(deadlineType, deadline).tone === 'closed';
}

const pad = (n: number) => String(n).padStart(2, '0');

/** '2026-12-31' → '2026.12.31' */
export function formatDate(ymd: string | null): string {
  if (!ymd) return '-';
  const d = parseDate(ymd);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}

/** 상세 D-day 패널: '2026.12.31 마감 (18:00까지)' */
export function formatDeadline(deadlineType: DeadlineType, deadline: string | null, note?: string | null): string {
  if (deadlineType === '상시') return '상시모집';
  if (deadlineType === '미정' || !deadline) return '마감일 미정';
  return `${formatDate(deadline)} 마감${note ? ` (${note})` : ''}`;
}

/** Date → 'YYYY-MM-DD' (캘린더 칸 비교용) */
export function toYmd(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 상세 마감 줄: '2026.12.31 (목) 18:00 마감' */
export function formatDeadlineLong(deadlineType: DeadlineType, deadline: string | null, note?: string | null): string {
  if (deadlineType === '상시') return '상시 모집';
  if (deadlineType === '미정' || !deadline) return '마감일 미정';
  const d = parseDate(deadline);
  const time = note?.match(/\d{1,2}:\d{2}/)?.[0];
  return `${formatDate(deadline)} (${WEEKDAYS[d.getDay()]}) ${time ? `${time} ` : ''}마감`;
}
