import { api, ApiError, delay, USE_MOCK } from './client';
import { mockPostings } from '../mocks/postings';
import { isClosed } from '../utils/deadline';
import type { Posting, PostingQuery } from '../types/posting';

/** 마감 임박순: 마감일 있는 공고 → 상시/미정 → 마감된 공고 */
function sortByDeadline(list: Posting[]): Posting[] {
  const rank = (p: Posting) => {
    if (isClosed(p.deadlineType, p.deadline)) return Number.MAX_SAFE_INTEGER;
    if (p.deadlineType !== '날짜' || !p.deadline) return Number.MAX_SAFE_INTEGER - 1;
    return new Date(p.deadline).getTime();
  };
  return [...list].sort((a, b) => rank(a) - rank(b));
}

export async function fetchPostings(query: PostingQuery = {}): Promise<Posting[]> {
  if (USE_MOCK) {
    await delay();
    const keyword = query.keyword?.trim().toLowerCase();
    const filtered = mockPostings.filter(
      (p) =>
        (!keyword ||
          p.title.toLowerCase().includes(keyword) ||
          (p.organizer ?? '').toLowerCase().includes(keyword) ||
          (p.summary ?? '').toLowerCase().includes(keyword)) &&
        (!query.type || p.type === query.type) &&
        (!query.tag || p.tags.includes(query.tag)),
    );
    return query.sort === 'latest' ? [...filtered].reverse() : sortByDeadline(filtered);
  }
  // 빈 값은 쿼리스트링에서 빼기
  const params = Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== ''));
  const { data } = await api.get<Posting[]>('/postings', { params });
  return data;
}

export async function fetchPosting(id: number): Promise<Posting> {
  if (USE_MOCK) {
    await delay();
    const found = mockPostings.find((p) => p.id === id);
    if (!found) throw new ApiError(404, '공고를 찾을 수 없어요.');
    return found;
  }
  const { data } = await api.get<Posting>(`/postings/${id}`);
  return data;
}

/** 랜딩 "마감 임박 TOP 3" */
export async function fetchClosingSoon(limit = 3): Promise<Posting[]> {
  const list = await fetchPostings({ sort: 'deadline' });
  return list.filter((p) => p.deadlineType === '날짜' && !isClosed(p.deadlineType, p.deadline)).slice(0, limit);
}
