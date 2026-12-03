import { Card, Tag } from '../common';
import { DeadlineText, FitBadge, ScrapButton } from './Badges';
import type { Posting } from '../../types/posting';
import type { Fit } from '../../types/recommend';
import { cx } from '../../utils/cx';
import styles from './posting.module.css';

interface PostingCardProps {
  posting: Posting;
  onClick?: () => void;
  /** 추천 카드: 지원 가능 여부 뱃지 */
  fit?: Fit;
  /** 맞춤 추천 화면: "추천 이유" 줄. null 이면 준비 중 문구 */
  reason?: string | null;
  /** compact: 랜딩 상단 AI 추천 영역의 작은 카드 (분야 태그·속성 태그 생략) */
  compact?: boolean;
}

export function PostingCard({ posting, onClick, fit, reason, compact }: PostingCardProps) {
  const { id, type, title, host, summary, applyEnd, deadlineType, tags, mode, unit } = posting;
  const showReason = reason !== undefined;

  return (
    <Card onClick={onClick} className={cx(styles.card, compact && styles.cardCompact)}>
      <div className={styles.cardTop}>
        <div className={styles.tagRow}>
          <Tag variant="type">{type}</Tag>
          {!compact && tags.slice(0, 1).map((t) => <Tag key={t}>{t}</Tag>)}
        </div>
        <ScrapButton id={id} />
      </div>

      <h3 className={styles.cardTitle}>{title}</h3>
      <p className={styles.hostRow}>
        <span className={styles.host}>{host}</span>
        <DeadlineText deadlineType={deadlineType} applyEnd={applyEnd} />
      </p>
      <p className={styles.summary}>{summary}</p>

      {!compact && (mode || unit) && (
        <div className={styles.tagRow}>
          {mode && <Tag variant="attr">{mode}</Tag>}
          {unit && <Tag variant="attr">{unit}</Tag>}
        </div>
      )}

      {fit && (
        <div className={cx(styles.cardFit, compact && styles.cardFitCompact)}>
          <FitBadge status={fit.status} />
        </div>
      )}

      {showReason && (
        <p className={styles.reason}>
          <strong>추천 이유:</strong> {reason ?? '추천 이유를 준비 중이에요'}
        </p>
      )}
    </Card>
  );
}
