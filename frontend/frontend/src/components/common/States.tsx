import type { CSSProperties, ReactNode } from 'react';
import styles from './common.module.css';
import { Button } from './Button';

export function LoadingState({ message = '불러오는 중이에요' }: { message?: string }) {
  return (
    <div className={styles.state} role="status">
      <div className={styles.spinner} />
      <p>{message}</p>
    </div>
  );
}

export function EmptyState({
  title = '아직 아무것도 없어요',
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.state}>
      <p className={styles.stateTitle}>{title}</p>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({
  title = '문제가 생겼어요',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className={styles.state} role="alert">
      <p className={styles.stateTitle}>{title}</p>
      <p>{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  );
}

/** 카드 자리 스켈레톤 */
export function Skeleton({ style }: { style?: CSSProperties }) {
  return <div className={styles.skeleton} style={style} aria-hidden />;
}
