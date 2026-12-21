import { createSchedule } from '../api/schedules';
import { getErrorMessage } from '../api/client';
import type { Posting } from '../types/posting';

/** "캘린더에 마감일 등록" 버튼 동작. 결과 메시지를 돌려줌 (토스트로 표시) */
export function useAddToCalendar() {
  return async (posting: Posting): Promise<string> => {
    if (posting.deadlineType !== '날짜' || !posting.deadline) return '마감일이 없어 일정은 등록되지 않아요.';
    try {
      await createSchedule(posting.id);
      return '캘린더에 마감일을 등록했어요.';
    } catch (e) {
      return getErrorMessage(e);
    }
  };
}
