import axios, { AxiosError } from 'axios';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
export const TOKEN_KEY = 'accessToken';

/** 화면에서 status 로 분기할 수 있게 만든 공통 에러 */
export class ApiError extends Error {
  readonly status: number | null;
  constructor(status: number | null, message: string) {
    super(message);
    this.status = status;
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  timeout: 15000,
});

// 요청: 토큰이 있으면 Authorization 헤더 추가 (인증 방식은 백엔드와 협의 후 수정)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 응답: 에러를 ApiError 하나로 통일
api.interceptors.response.use(
  (res) => res,
  (error: AxiosError<{ message?: string }>) => {
    if (error.code === 'ECONNABORTED') {
      return Promise.reject(new ApiError(null, '요청 시간이 초과됐어요. 잠시 후 다시 시도해 주세요.'));
    }
    if (!error.response) {
      return Promise.reject(new ApiError(null, '서버에 연결할 수 없어요. 네트워크를 확인해 주세요.'));
    }

    const { status, data } = error.response;
    if (status === 401) localStorage.removeItem(TOKEN_KEY);

    const fallback: Record<number, string> = {
      400: '입력값을 다시 확인해 주세요.',
      401: '로그인이 필요해요.',
      403: '접근 권한이 없어요.',
      404: '요청한 정보를 찾을 수 없어요.',
      422: '내용을 읽을 수 없어요.',
      500: '서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.',
    };
    return Promise.reject(
      new ApiError(status, data?.message ?? fallback[status] ?? '알 수 없는 오류가 발생했어요.'),
    );
  },
);

export function getErrorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return '알 수 없는 오류가 발생했어요.';
}

/** mock 모드에서 네트워크 지연 흉내 */
export const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms));
