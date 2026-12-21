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

/** 충족 / 부족 / 해당 없음(제한 없음) / 확인 필요(판단 불가) */
export type FitRowStatus = 'met' | 'unmet' | 'none' | 'unknown';

export interface FitRow {
  key: 'grade' | 'education' | 'major';
  label: string; // 학년 · 3학년 이상
  value: string; // 3학년 이상
  status: FitRowStatus;
}

export const FIT_ROW_TEXT: Record<FitRowStatus, string> = {
  met: '충족',
  unmet: '부족',
  none: '해당 없음',
  unknown: '확인 필요',
};

/** 공고 상세·분석 화면 "지원 가능 여부" 행 (학년 / 학력 / 전공) */
export function getFitRows(posting: Posting, profile: UserProfile | null): FitRow[] {
  const { minGrade, maxGrade, allowedMajors, targetGroup } = posting;

  // 학년
  const grade = gradeLabel(minGrade, maxGrade);
  let gradeStatus: FitRowStatus = 'none';
  if (minGrade || maxGrade) {
    const g = profile?.grade ?? 0;
    gradeStatus = (!minGrade || g >= minGrade) && (!maxGrade || g <= maxGrade) ? 'met' : 'unmet';
  }

  // 학력: 서비스 이용자가 대학생이라 '대학'이 들어간 대상이면 충족으로 판단
  const education = targetGroup ?? '정보 없음';
  const eduStatus: FitRowStatus = !targetGroup ? 'unknown' : targetGroup.includes('대학') ? 'met' : 'unknown';

  // 전공
  const major = allowedMajors.length ? allowedMajors.join(', ') : '제한 없음';
  let majorStatus: FitRowStatus = 'none';
  if (allowedMajors.length) {
    const mine = profile?.major ?? '';
    majorStatus = mine && allowedMajors.some((m) => mine.includes(m) || m.includes(mine)) ? 'met' : 'unmet';
  }

  return [
    { key: 'grade', label: `학년 · ${grade}`, value: grade, status: gradeStatus },
    { key: 'education', label: `학력 · ${education}`, value: education, status: eduStatus },
    { key: 'major', label: `전공 · ${major}`, value: major, status: majorStatus },
  ];
}

/**
 * 프로필과 공고 자격(학년·전공)을 비교해서 "지원 가능 여부"를 계산.
 * 추천 API 는 fit 을 내려주므로 그 값을 쓰고, 상세·분석 화면에서만 이 함수로 계산.
 */
export function computeFit(posting: Posting, profile: UserProfile | null): Fit {
  const rows = getFitRows(posting, profile).filter((r) => r.key !== 'education');
  const met = rows.filter((r) => r.status !== 'unmet').map((r) => r.label);
  const unmet = rows.filter((r) => r.status === 'unmet').map((r) => r.label);
  return { status: unmet.length === 0 ? 'eligible' : 'partial', met, unmet };
}
