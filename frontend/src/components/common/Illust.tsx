import type { ReactNode } from 'react';
import styles from './common.module.css';
import { ILLUSTS, type IllustName } from './illusts';

/** 일러스트 + 제목 + 설명 + 버튼 (분석 전/중/실패, 결과 없음, 스크랩 없음 등) */
export function IllustState({
  name,
  title,
  description,
  action,
  children,
}: {
  name: IllustName;
  title: string;
  description?: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={styles.illustState}>
      <img src={ILLUSTS[name]} alt="" width={240} height={200} />
      <p className={styles.illustTitle}>{title}</p>
      {description && <p className={styles.illustDesc}>{description}</p>}
      {children}
      {action && <div className={styles.illustAction}>{action}</div>}
    </div>
  );
}
