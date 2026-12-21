/** 분석 결과의 AI 지원 전략을 공고 상세에서도 보이도록 잠깐 저장 */
export function saveStrategy(id: number, strategy: string[]) {
  try {
    sessionStorage.setItem(`strategy-${id}`, JSON.stringify(strategy));
  } catch {
    /* 무시 */
  }
}
export function loadStrategy(id: number): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(`strategy-${id}`) ?? '[]');
  } catch {
    return [];
  }
}
