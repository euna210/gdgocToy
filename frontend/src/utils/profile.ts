import { MAX_KEYWORDS } from '../types/profile';

export function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((v) => v !== item) : [...list, item];
}

/** "AI, 백엔드, 해커톤" → ['AI', '백엔드', '해커톤'] (중복 제거, 최대 5개) */
export function parseKeywords(text: string): string[] {
  const list = text
    .split(/[,\n]/)
    .map((v) => v.trim())
    .filter(Boolean);
  return [...new Set(list)].slice(0, MAX_KEYWORDS);
}
