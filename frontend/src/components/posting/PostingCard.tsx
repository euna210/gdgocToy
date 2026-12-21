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
  /** 스크랩 상태가 바뀌었을 때 (내정보 스크랩 목록 새로고침용) */
  onScrapChange?: (scrapped: boolean) => void;
}

export function PostingCard({ posting, onClick, fit, reason, compact, onScrapChange }: PostingCardProps) {
  const { type, title, organizer, summary, deadline, deadlineType, tags, mode, participation } = posting;
  const showReason = reason !== undefined;

  return (
    <Card onClick={onClick} className={cx(styles.card, compact && styles.cardCompact, showReason && styles.cardLarge)}>
      <div className={styles.cardTop}>
        <div className={styles.tagRow}>
          <Tag variant="type">{type}</Tag>
          {!compact && tags.slice(0, 1).map((t) => <Tag key={t}>{t}</Tag>)}
        </div>
        <ScrapButton posting={posting} size={showReason ? 22 : 18} onChange={onScrapChange} />
      </div>

      <h3 className={styles.cardTitle}>{title}</h3>
      <p className={styles.hostRow}>
        <span className={styles.host}>{organizer ?? '주최 정보 없음'}</span>
        <DeadlineText deadlineType={deadlineType} deadline={deadline} />
      </p>
      {summary && <p className={styles.summary}>{summary}</p>}

      {!compact && (mode || participation) && (
        <div className={styles.tagRow}>
          {mode && <Tag variant="attr">{mode}</Tag>}
          {participation && <Tag variant="attr">{participation === '둘다' ? '개인/팀' : participation}</Tag>}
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
