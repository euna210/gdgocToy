import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './toast.module.css';

type ToastKind = 'success' | 'error';

/** Figma "Toast/*": 화면 하단 중앙(아래에서 40px)에 3초간 표시 */
export function useToast(duration = 3000) {
  const [toast, setToast] = useState<{ message: string; kind: ToastKind } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), duration);
    return () => clearTimeout(t);
  }, [toast, duration]);

  const showToast = useCallback((message: string, kind: ToastKind = 'success') => setToast({ message, kind }), []);

  const node = toast
    ? createPortal(
        <div className={styles.toast} role="status">
          <svg viewBox="0 0 22 22" width={22} height={22} aria-hidden className={styles.icon}>
            <circle cx="11" cy="11" r="11" fill="#fff" />
            {toast.kind === 'success' ? (
              <path d="M6.5 11.3l3.1 3 5.9-6.1" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <>
                <path d="M11 6v6.2" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" />
                <circle cx="11" cy="15.6" r="1.3" fill="currentColor" />
              </>
            )}
          </svg>
          {toast.message}
        </div>,
        document.body,
      )
    : null;

  return { toast: node, showToast };
}
