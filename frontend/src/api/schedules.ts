import { api, ApiError, delay, USE_MOCK } from './client';
import { mockPostings } from '../mocks/postings';
import type { Schedule } from '../types/recommend';

// mock 모드용 메모리 저장소
let mockSchedules: Schedule[] = [];
let mockSeq = 1;

/** 월별 일정: GET /api/schedules?year=&month= */
export async function fetchSchedules(year: number, month: number): Promise<Schedule[]> {
  if (USE_MOCK) {
    await delay();
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    return mockSchedules.filter((s) => s.date.startsWith(prefix));
  }
  const { data } = await api.get<Schedule[]>('/schedules', { params: { year, month } });
  return data;
}

/** 일정 등록: POST /api/schedules { postingId } */
export async function createSchedule(postingId: number): Promise<Schedule> {
  if (USE_MOCK) {
    await delay(200);
    const p = mockPostings.find((v) => v.id === postingId);
    if (!p || p.deadlineType !== '날짜' || !p.deadline) throw new ApiError(400, '등록할 수 있는 마감일이 없어요.');
    if (mockSchedules.some((s) => s.postingId === postingId)) throw new ApiError(400, '이미 등록된 일정이에요.');
    const s = { id: mockSeq++, postingId, title: `${p.title} 마감`, date: p.deadline };
    mockSchedules = [...mockSchedules, s];
    return s;
  }
  const { data } = await api.post<Schedule>('/schedules', { postingId });
  return data;
}

/** 일정 삭제: DELETE /api/schedules/{id} (스크랩은 유지됨) */
export async function deleteSchedule(id: number): Promise<void> {
  if (USE_MOCK) {
    await delay(200);
    mockSchedules = mockSchedules.filter((s) => s.id !== id);
    return;
  }
  await api.delete(`/schedules/${id}`);
}
