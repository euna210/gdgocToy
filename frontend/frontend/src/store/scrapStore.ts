import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// 카드의 ☆ 스크랩. 백엔드 스크랩 API 가 생기면 toggle 안에서 API 호출 추가
interface ScrapState {
  ids: number[];
  toggle: (id: number) => void;
}

export const useScrapStore = create<ScrapState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) =>
        set((s) => ({ ids: s.ids.includes(id) ? s.ids.filter((v) => v !== id) : [...s.ids, id] })),
    }),
    { name: 'scraps' },
  ),
);
