import { useCalendarStore } from '../store/calendarStore';
import type { AnalyzedPosting } from '../types/posting';

/** "캘린더에 마감일 등록" 버튼 동작. 결과 메시지를 돌려줌 (토스트로 표시) */
export function useAddToCalendar() {
  const add = useCalendarStore((s) => s.add);

  return (posting: AnalyzedPosting, id?: number): string => {
    if (posting.deadlineType !== 'date' || !posting.applyEnd) return '마감일이 정해지지 않은 공고예요.';
    const ok = add({
      key: id !== undefined ? String(id) : `${posting.title}-${posting.applyEnd}`,
      title: posting.title,
      date: posting.applyEnd,
    });
    return ok ? '캘린더에 마감일을 등록했어요.' : '이미 캘린더에 등록된 공고예요.';
  };
}
