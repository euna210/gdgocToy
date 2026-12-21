import type { Posting } from '../types/posting';
import type { UserProfile } from '../types/profile';
import type { Fit } from '../types/recommend';

/** 학년 조건 문구: 3학년 이상 / 1~2학년 / 제한 없음 */
export function gradeLabel(minGrade: number | null, maxGrade: number | null): string {
  if (minGrade && maxGrade) return minGrade === maxGrade ? `${minGrade}학년` : `${minGrade}~${maxGrade}학년`;
  if (minGrade) return `${minGrade}학년 이상`;
  if (maxGrade) return `${maxGrade}학년 이하`;
  return '제한 없음';
}

/**
 * 프로필과 공고 자격(학년·전공)을 비교해서 "지원 가능 여부"를 계산.
 * 추천 API 는 fit 을 내려주므로 그 값을 쓰고, 상세·분석 화면에서만 이 함수로 계산.
 */
export function computeFit(posting: Posting, profile: UserProfile | null): Fit {
  const { minGrade, maxGrade, allowedMajors } = posting;
  const met: string[] = [];
  const unmet: string[] = [];

  if (minGrade || maxGrade) {
    const g = profile?.grade ?? 0;
    const ok = (!minGrade || g >= minGrade) && (!maxGrade || g <= maxGrade);
    if (ok) met.push(`학년 조건 (${g}학년)`);
    else unmet.push(`학년 조건 (${gradeLabel(minGrade, maxGrade)})`);
  } else {
    met.push('학년 제한 없음');
  }

  if (allowedMajors.length > 0) {
    const major = profile?.major ?? '';
    const ok = allowedMajors.some((m) => major.includes(m) || m.includes(major));
    if (ok && major) met.push(`전공 (${major})`);
    else unmet.push(`전공 (${allowedMajors.join(', ')})`);
  } else {
    met.push('전공 제한 없음');
  }

  return { status: unmet.length === 0 ? 'eligible' : 'partial', met, unmet };
}
