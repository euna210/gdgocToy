import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile } from '../types/profile';

interface ProfileState {
  /** 서버에서 받은 프로필 (id = 서버 발급 UUID) */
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
      // v3: 서버 UUID(id)·interestKeywords 추가. 예전 형식의 저장값은 버리고 다시 입력받음
      version: 3,
      migrate: () => ({ profile: null }) as unknown as ProfileState,
    },
  ),
);

/** API 요청 헤더용 사용자 UUID */
export const getUserId = (): string | null => useProfileStore.getState().profile?.id ?? null;
