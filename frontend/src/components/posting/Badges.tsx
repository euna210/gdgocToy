import { useState } from 'react';
import { AlertCircleIcon, CheckIcon, StarIcon } from '../common';
import { useToast } from '../common/Toast';
import { addScrap, removeScrap } from '../../api/scraps';
import { getErrorMessage } from '../../api/client';
import type { DeadlineType, Posting } from '../../types/posting';
import type { FitStatus } from '../../types/recommend';
import { getDeadlineInfo } from '../../utils/deadline';
import { useScrapStore } from '../../store/scrapStore';
import { cx } from '../../utils/cx';
import styles from './posting.module.css';

/** "D-12" (파랑) / 5일 이내 빨강 / 마감·상시·미정 회색 */
export function DeadlineText({ deadlineType, deadline }: { deadlineType: DeadlineType; deadline: string | null }) {
  const { label, tone } = getDeadlineInfo(deadlineType, deadline);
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

/** ☆ 스크랩 버튼: 서버에 스크랩 등록/취소. 마감일 있는 공고는 서버가 캘린더에 자동 등록 */
export function ScrapButton({
  posting,
  size = 18,
  onChange,
}: {
  posting: Pick<Posting, 'id' | 'scrapped'>;
  size?: number;
  /** 스크랩 목록 화면에서 취소 시 목록 새로고침 등에 사용 */
  onChange?: (scrapped: boolean) => void;
}) {
  const { id } = posting;
  const override = useScrapStore((s) => s.overrides[id]);
  const setScrapped = useScrapStore((s) => s.setScrapped);
  const scrapped = override ?? posting.scrapped;
  const [busy, setBusy] = useState(false);
  const { toast, showToast } = useToast();

  const onClick = async (e: React.MouseEvent) => {
    e.stopPropagation(); // 카드 클릭으로 번지지 않게
    if (busy) return;
    const next = !scrapped;
    setBusy(true);
    setScrapped(id, next); // 먼저 화면에 반영
    try {
      if (next) {
        const res = await addScrap(id);
        showToast(
          res.scheduleRegistered
            ? '스크랩했어요. 캘린더에 마감일도 등록했어요.'
            : '스크랩했어요. 마감일이 없어 일정은 등록되지 않았어요.',
        );
      } else {
        await removeScrap(id);
        showToast('스크랩을 취소했어요.');
      }
      onChange?.(next);
    } catch (err) {
      setScrapped(id, !next); // 실패하면 되돌리기
      showToast(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={cx(styles.scrap, scrapped && styles.scrapOn)}
        aria-pressed={scrapped}
        aria-label={scrapped ? '스크랩 해제' : '스크랩'}
        onClick={onClick}
        disabled={busy}
      >
        <StarIcon size={size} filled={scrapped} />
      </button>
      {toast}
    </>
  );
}
