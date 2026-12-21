// Figma 아이콘 에셋을 내려받을 수 없어서 같은 모양으로 그린 임시 아이콘입니다.
// Figma 에서 SVG 로 export 해서 src/assets/icons/ 에 넣고 교체하면 정확히 맞습니다.
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = (size: number, props: SVGProps<SVGSVGElement>) => ({
  width: size,
  height: size,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...props,
});

export function StarIcon({ size = 18, filled, ...p }: IconProps & { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" {...base(size, p)} strokeWidth={1.6} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 2.8l2.85 5.78 6.37.93-4.61 4.49 1.09 6.35L12 17.35l-5.7 3 1.09-6.35-4.61-4.49 6.37-.93z" />
    </svg>
  );
}

export function CheckIcon({ size = 12, ...p }: IconProps) {
  return (
    <svg viewBox="0 0 12 10" {...base(size, p)} strokeWidth={2.2}>
      <path d="M1.2 5.2l3.2 3.1L10.8 1.6" />
    </svg>
  );
}

export function AlertCircleIcon({ size = 14, ...p }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" {...base(size, p)} strokeWidth={1.6}>
      <circle cx="8" cy="8" r="6.6" />
      <path d="M8 4.6v4M8 11.2v.1" />
    </svg>
  );
}

export function SearchIcon({ size = 21, ...p }: IconProps) {
  return (
    <svg viewBox="0 0 22 22" {...base(size, p)}>
      <circle cx="9.5" cy="9.5" r="7.5" />
      <path d="M15 15l5.5 5.5" />
    </svg>
  );
}

export function ChevronRightIcon({ size = 12, ...p }: IconProps) {
  return (
    <svg viewBox="0 0 8 14" {...base(size, p)} width={size / 2} height={size}>
      <path d="M1 1l6 6-6 6" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 10, ...p }: IconProps) {
  return (
    <svg viewBox="0 0 12 7" {...base(size, p)} width={size} height={size / 2}>
      <path d="M1 1l5 5 5-5" />
    </svg>
  );
}

export function EditIcon({ size = 16, ...p }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" {...base(size, p)}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z" />
    </svg>
  );
}

/** ✦ 반짝이 (AI 추천, AI 지원 전략) */
export function SparkleIcon({ size = 24, ...p }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden fill="currentColor" {...p}>
      <path d="M12 0c.6 6.6 5.4 11.4 12 12-6.6.6-11.4 5.4-12 12-.6-6.6-5.4-11.4-12-12C6.6 11.4 11.4 6.6 12 0z" />
    </svg>
  );
}

/** ↗ 외부 링크 (원문 보기) */
export function ExternalIcon({ size = 14, ...p }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" {...base(size, p)} strokeWidth={2}>
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

/** 파란 원 안의 체크 (내 정보와 일치, 충족한 조건) */
export function CheckCircleIcon({ size = 14, ...p }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden {...p}>
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path d="M4.6 8.2l2.3 2.2 4.5-4.7" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
