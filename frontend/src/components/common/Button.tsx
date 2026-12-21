import type { ButtonHTMLAttributes } from 'react';
import styles from './common.module.css';
import { cx } from '../../utils/cx';

export type ButtonVariant = 'primary' | 'light' | 'white' | 'navy' | 'dark' | 'outline' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(styles.btn, styles[variant], styles[size], fullWidth && styles.full, className)}
      {...rest}
    />
  );
}
