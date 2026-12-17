import { AlertCircleIcon, CheckIcon, StarIcon } from '../common';
import type { DeadlineType } from '../../types/posting';
import type { FitStatus } from '../../types/recommend';
import { getDeadlineInfo } from '../../utils/deadline';
import { useScrapStore } from '../../store/scrapStore';
import { cx } from '../../utils/cx';
import styles from './posting.module.css';

/** "D-12" (파랑) / 5일 이내 빨강 / 마감·상시·미정 회색 */
export function DeadlineText({
  deadlineType,
  applyEnd,
}: {
  deadlineType: DeadlineType;
  applyEnd: string | null;
}) {
  const { label, tone } = getDeadlineInfo(deadlineType, applyEnd);
  return <span className={cx(styles.deadline, styles[`deadline-${tone}`])}>{label}</span>;
}

/** 지원 가능 / 일부 부족 */
export function FitBadge({ status }: { status: FitStatus }) {
  return status === 'eligible' ? (
    <span className={cx(styles.fit, styles.fitOk)}>
      <CheckIcon size={11} />
      지원 가능
    </span>
  ) : (
    <span className={cx(styles.fit, styles.fitPartial)}>
      <AlertCircleIcon size={14} />
      일부 부족
    </span>
  );
}

/** ☆ 스크랩 버튼 */
export function ScrapButton({ id, size = 18 }: { id: number; size?: number }) {
  const scrapped = useScrapStore((s) => s.ids.includes(id));
  const toggle = useScrapStore((s) => s.toggle);
  return (
    <button
      type="button"
      className={cx(styles.scrap, scrapped && styles.scrapOn)}
      aria-pressed={scrapped}
      aria-label={scrapped ? '스크랩 해제' : '스크랩'}
      onClick={(e) => {
        e.stopPropagation(); // 카드 클릭으로 번지지 않게
        toggle(id);
      }}
    >
      <StarIcon size={size} filled={scrapped} />
    </button>
  );
}
