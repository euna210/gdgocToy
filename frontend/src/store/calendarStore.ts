import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// "캘린더에 마감일 등록"으로 담은 공고. 캘린더 화면(3주차)에서 이 목록을 그리면 됨
export interface CalendarItem {
  key: string; // 저장된 공고면 id, 분석 결과면 제목+마감일
  title: string;
  date: string; // ISO
}

interface CalendarState {
  items: CalendarItem[];
  add: (item: CalendarItem) => boolean; // 이미 있으면 false
}

export const useCalendarStore = create<CalendarState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item) => {
        if (get().items.some((i) => i.key === item.key)) return false;
        set((s) => ({ items: [...s.items, item] }));
        return true;
      },
    }),
    { name: 'calendar' },
  ),
);
