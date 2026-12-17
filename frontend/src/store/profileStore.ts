import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile } from '../types/profile';

interface ProfileState {
  profile: UserProfile | null;
  setProfile: (profile: UserProfile) => void;
  clearProfile: () => void;
}

// 새로고침해도 유지되도록 localStorage에 저장
export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      profile: null,
      setProfile: (profile) => set({ profile }),
      clearProfile: () => set({ profile: null }),
    }),
    {
      name: 'user-profile',
      // 프로필 구조가 바뀌면 version 을 올리세요. 예전 형식의 저장값은 버리고 다시 입력받음
      version: 2,
      migrate: () => ({ profile: null }) as unknown as ProfileState,
    },
  ),
);
