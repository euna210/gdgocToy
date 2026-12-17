import { api, ApiError, delay, USE_MOCK } from './client';
import { mockPostings, mockStrategy } from '../mocks/postings';
import type { AnalysisResult } from '../types/recommend';

export type AnalysisInput =
  | { kind: 'url'; url: string }
  | { kind: 'pdf'; file: File }
  | { kind: 'text'; text: string };

// LLM 분석은 오래 걸리니 timeout 을 길게
const ANALYSIS_TIMEOUT = 60000;

export async function analyzePosting(input: AnalysisInput): Promise<AnalysisResult> {
  if (USE_MOCK) {
    await delay(1500);
    if (input.kind === 'url' && input.url.includes('fail')) {
      throw new ApiError(422, '공고 내용을 읽을 수 없는 페이지예요. PDF로 올리거나 텍스트로 붙여넣어 주세요.');
    }
    const { id, ...posting } = mockPostings[0];
    void id;
    return { posting, strategy: mockStrategy };
  }

  // 경로는 백엔드·AI팀 협의 결과(백엔드 경유 or AI 서버 직접)에 맞춰 수정
  if (input.kind === 'pdf') {
    const form = new FormData();
    form.append('file', input.file);
    const { data } = await api.post<AnalysisResult>('/analysis/pdf', form, { timeout: ANALYSIS_TIMEOUT });
    return data;
  }
  const body = input.kind === 'url' ? { url: input.url } : { text: input.text };
  const { data } = await api.post<AnalysisResult>(`/analysis/${input.kind}`, body, {
    timeout: ANALYSIS_TIMEOUT,
  });
  return data;
}
