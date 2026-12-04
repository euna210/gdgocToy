import type { AnalyzedPosting } from '../types/posting';
import type { UserProfile } from '../types/profile';
import type { Fit } from '../types/recommend';

/**
 * 프로필과 공고 자격을 비교해서 "지원 가능 여부"를 계산.
 * 백엔드/AI가 fit 을 내려주면 그 값을 우선 사용하고, 없을 때만 이 함수로 대체.
 */
export function computeFit(posting: AnalyzedPosting, profile: UserProfile | null): Fit {
  const { eligibility } = posting.details;
  const met: string[] = [];
  const unmet: string[] = [];

  if (eligibility.education) met.push(eligibility.education);

  if (eligibility.minGrade) {
    if (profile && profile.grade >= eligibility.minGrade) {
      met.push(`학년 조건 (${profile.grade}학년)`);
    } else {
      unmet.push(`학년 조건 (${eligibility.minGrade}학년 이상)`);
    }
  }

  if (eligibility.majors && eligibility.majors.length > 0) {
    const ok = profile && eligibility.majors.some((m) => profile.major.includes(m));
    if (ok) met.push(`전공 (${profile!.major})`);
    else unmet.push(`전공 (${eligibility.major})`);
  }

  return { status: unmet.length === 0 ? 'eligible' : 'partial', met, unmet };
}
