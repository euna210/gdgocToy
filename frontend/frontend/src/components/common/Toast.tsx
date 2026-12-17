import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './toast.module.css';

/** const { toast, showToast } = useToast(); ... {toast} 를 JSX 어딘가에 렌더 */
export function useToast(duration = 2200) {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), duration);
    return () => clearTimeout(t);
  }, [message, duration]);

  const showToast = useCallback((msg: string) => setMessage(msg), []);

  const toast = message
    ? createPortal(
        <div className={styles.toast} role="status">
          {message}
        </div>,
        document.body,
      )
    : null;

  return { toast, showToast };
}
