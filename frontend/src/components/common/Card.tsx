import type { HTMLAttributes } from 'react';
import styles from './common.module.css';
import { cx } from '../../utils/cx';

export function Card({ className, onClick, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const clickable = Boolean(onClick);
  return (
    <div
      className={cx(styles.card, clickable && styles.clickable, className)}
      onClick={onClick}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === 'Enter') e.currentTarget.click();
            }
          : undefined
      }
      {...rest}
    />
  );
}
