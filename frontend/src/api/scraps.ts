import { api, delay, USE_MOCK } from './client';
import { mockPostings } from '../mocks/postings';
import type { Posting } from '../types/posting';
import type { ScrapResult } from '../types/recommend';

// mock 모드용 메모리 저장소
const mockScraps = new Set<number>();

/** 스크랩 목록: GET /api/scraps */
export async function fetchScraps(): Promise<Posting[]> {
  if (USE_MOCK) {
    await delay();
    return mockPostings.filter((p) => mockScraps.has(p.id)).map((p) => ({ ...p, scrapped: true }));
  }
  const { data } = await api.get<Posting[]>('/scraps');
  return data;
}

/** 스크랩 등록: POST /api/scraps/{postingId} (마감일 있으면 서버가 캘린더에 자동 등록) */
export async function addScrap(postingId: number): Promise<ScrapResult> {
  if (USE_MOCK) {
    await delay(200);
    mockScraps.add(postingId);
    const p = mockPostings.find((v) => v.id === postingId);
    return { postingId, scrapped: true, scheduleRegistered: p?.deadlineType === '날짜' };
  }
  const { data } = await api.post<ScrapResult>(`/scraps/${postingId}`);
  return data;
}

/** 스크랩 취소: DELETE /api/scraps/{postingId} (캘린더 일정은 유지됨) */
export async function removeScrap(postingId: number): Promise<void> {
  if (USE_MOCK) {
    await delay(200);
    mockScraps.delete(postingId);
    return;
  }
  await api.delete(`/scraps/${postingId}`);
}
