import type { ReactNode } from 'react';
import styles from './common.module.css';
import { cx } from '../../utils/cx';

/** type: 공고유형 / category: 분야·프로필 / attr: 참여형태·단위 */
export type TagVariant = 'type' | 'category' | 'attr';

export function Tag({
  variant = 'category',
  className,
  children,
}: {
  variant?: TagVariant;
  className?: string;
  children: ReactNode;
}) {
  return <span className={cx(styles.tag, styles[variant], className)}>{children}</span>;
}

/** 선택용 칩 (학년, 관심 분야, 공고 유형 필터) */
export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cx(styles.chip, selected && styles.chipSelected)}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
