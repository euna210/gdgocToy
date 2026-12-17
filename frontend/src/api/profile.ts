import { api, delay, USE_MOCK } from './client';
import type { UserProfile } from '../types/profile';

// 엔드포인트 경로는 백엔드 API 명세에 맞춰 수정
export async function saveProfile(profile: UserProfile): Promise<UserProfile> {
  if (USE_MOCK) {
    await delay();
    return profile;
  }
  const { data } = await api.post<UserProfile>('/profiles', profile);
  return data;
}

export async function fetchMyProfile(): Promise<UserProfile> {
  const { data } = await api.get<UserProfile>('/profiles/me');
  return data;
}

export async function updateProfile(profile: UserProfile): Promise<UserProfile> {
  if (USE_MOCK) {
    await delay();
    return profile;
  }
  const { data } = await api.put<UserProfile>('/profiles/me', profile);
  return data;
}
