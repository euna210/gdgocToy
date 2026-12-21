import { api, delay, USE_MOCK } from './client';
import type { ProfileInput, UserProfile } from '../types/profile';

/** 최초 등록: POST /api/profiles → 서버가 UUID(id) 발급 */
export async function createProfile(input: ProfileInput): Promise<UserProfile> {
  if (USE_MOCK) {
    await delay();
    return { ...input, id: crypto.randomUUID() };
  }
  const { data } = await api.post<UserProfile>('/profiles', input);
  return data;
}

/** 내 프로필 조회: GET /api/profiles/me (X-User-Id) */
export async function fetchMyProfile(): Promise<UserProfile> {
  const { data } = await api.get<UserProfile>('/profiles/me');
  return data;
}

/** 수정: PUT /api/profiles/me (전체 프로필 전달) */
export async function updateProfile(id: string, input: ProfileInput): Promise<UserProfile> {
  if (USE_MOCK) {
    await delay();
    return { ...input, id };
  }
  const { data } = await api.put<UserProfile>('/profiles/me', input);
  return data;
}
