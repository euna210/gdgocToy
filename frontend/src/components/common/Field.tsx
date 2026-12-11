import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { useId } from 'react';
import styles from './common.module.css';
import { cx } from '../../utils/cx';

interface FieldWrapProps {
  label?: string;
  required?: boolean;
  /** "(선택)", "(복수선택)" 같은 보조 라벨 */
  labelNote?: string;
  hint?: string;
  error?: string;
}

/** 라벨 + 입력 요소 + 힌트/에러. 칩 묶음처럼 input 이 아닌 것도 감쌀 수 있음 */
export function FieldWrap({
  id,
  label,
  required,
  labelNote,
  hint,
  error,
  children,
}: FieldWrapProps & { id?: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
          {required && <span className={styles.required}>*</span>}
          {labelNote && <span className={styles.optional}>{labelNote}</span>}
        </label>
      )}
      {children}
      {error ? <p className={styles.error}>{error}</p> : hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}

export function Input({
  label,
  required,
  labelNote,
  hint,
  error,
  className,
  ...rest
}: FieldWrapProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} required={required} labelNote={labelNote} hint={hint} error={error}>
      <input
        id={id}
        className={cx(styles.control, error && styles.controlError, className)}
        aria-invalid={Boolean(error)}
        {...rest}
      />
    </FieldWrap>
  );
}

export function TextArea({
  label,
  required,
  labelNote,
  hint,
  error,
  className,
  ...rest
}: FieldWrapProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} required={required} labelNote={labelNote} hint={hint} error={error}>
      <textarea
        id={id}
        className={cx(styles.control, error && styles.controlError, className)}
        aria-invalid={Boolean(error)}
        {...rest}
      />
    </FieldWrap>
  );
}
