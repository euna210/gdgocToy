import { api, delay, USE_MOCK } from './client';
import { mockPostings } from '../mocks/postings';
import { computeFit } from '../utils/fit';
import { isClosed } from '../utils/deadline';
import type { UserProfile } from '../types/profile';
import type { Recommendation } from '../types/recommend';

export async function fetchRecommendations(profile: UserProfile): Promise<Recommendation[]> {
  if (USE_MOCK) {
    await delay(800);
    // 관심 분야·희망 유형이 겹치는 공고를 흉내로 추천 (진짜 로직은 AI 서버)
    return mockPostings
      .filter((p) => !isClosed(p.deadlineType, p.applyEnd))
      .map((posting) => {
        const tagHit = posting.tags.filter((t) => profile.interests.includes(t));
        const typeHit = profile.preferredTypes.includes(posting.type);
        const score = tagHit.length * 0.7 + (typeHit ? 0.3 : 0);
        const reasons = [
          tagHit.length ? `관심 분야 '${tagHit.join(', ')}'과 일치` : '',
          typeHit ? `희망 유형 '${posting.type}'` : '',
        ].filter(Boolean);
        return {
          posting,
          score,
          fit: computeFit(posting, profile),
          reason: reasons.length ? `${reasons.join('하고 ')}이에요` : undefined,
        };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);
  }
  const { data } = await api.get<Recommendation[]>('/recommendations');
  return data;
}
