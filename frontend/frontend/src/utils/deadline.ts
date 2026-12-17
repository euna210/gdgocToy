import type { DeadlineType } from '../types/posting';

export type DeadlineTone = 'urgent' | 'normal' | 'closed' | 'neutral';

export interface DeadlineInfo {
  label: string;
  tone: DeadlineTone;
}

const DAY = 1000 * 60 * 60 * 24;

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/**
 * 마감일 표시 규칙
 * - date: D-day / D-n (5일 이내면 urgent = 빨강, 디자인 "마감 임박 TOP 3" 기준), 지났으면 "마감"
 * - always: "상시모집"
 * - undecided: "마감 미정"
 */
export function getDeadlineInfo(
  deadlineType: DeadlineType,
  applyEnd: string | null,
  now: Date = new Date(),
): DeadlineInfo {
  if (deadlineType === 'always') return { label: '상시모집', tone: 'neutral' };
  if (deadlineType === 'undecided' || !applyEnd) return { label: '마감 미정', tone: 'neutral' };

  const diff = Math.round((startOfDay(new Date(applyEnd)) - startOfDay(now)) / DAY);
  if (diff < 0) return { label: '마감', tone: 'closed' };
  if (diff === 0) return { label: 'D-day', tone: 'urgent' };
  return { label: `D-${diff}`, tone: diff <= 5 ? 'urgent' : 'normal' };
}

export function isClosed(deadlineType: DeadlineType, applyEnd: string | null): boolean {
  return getDeadlineInfo(deadlineType, applyEnd).tone === 'closed';
}

const pad = (n: number) => String(n).padStart(2, '0');

/** '2026-12-31T18:00:00' → '2026.12.31' */
export function formatDate(iso: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}

/** '2026-12-31T18:00:00' → '2026.12.31 18:00 마감' (상세 D-day 패널) */
export function formatDeadline(deadlineType: DeadlineType, applyEnd: string | null): string {
  if (deadlineType === 'always') return '상시모집';
  if (deadlineType === 'undecided' || !applyEnd) return '마감일 미정';
  const d = new Date(applyEnd);
  return `${formatDate(applyEnd)} ${pad(d.getHours())}:${pad(d.getMinutes())} 마감`;
}
