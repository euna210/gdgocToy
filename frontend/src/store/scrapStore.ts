import { create } from 'zustand';

// 스크랩 여부의 기준은 서버(posting.scrapped).
// 화면 사이를 오가도 방금 누른 스크랩 상태가 유지되도록, 이번 세션에서 바꾼 값만 기억해 둠
interface ScrapState {
  overrides: Record<number, boolean>;
  setScrapped: (id: number, scrapped: boolean) => void;
}

export const useScrapStore = create<ScrapState>()((set) => ({
  overrides: {},
  setScrapped: (id, scrapped) => set((s) => ({ overrides: { ...s.overrides, [id]: scrapped } })),
}));
