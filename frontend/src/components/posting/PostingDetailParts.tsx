// 공고 상세 / 공고 분석 결과 화면에서 같이 쓰는 블록들 (Figma "5. 공고 분석" 결과 영역)
import { useEffect, useState } from 'react';
import { Button, CheckCircleIcon, CheckIcon, ExternalIcon, SparkleIcon, Tag } from '../common';
import { FitBadge, ScrapButton } from './Badges';
import { formatDate, formatDeadlineLong, getDeadlineInfo } from '../../utils/deadline';
import { FIT_ROW_TEXT, getFitRows, type FitRow } from '../../utils/fit';
import type { Posting } from '../../types/posting';
import type { UserProfile } from '../../types/profile';
import { cx } from '../../utils/cx';
import styles from './posting.module.css';

const openLink = (link: string) => window.open(link, '_blank', 'noopener,noreferrer');

const PARTICIPATION_TEXT = { 개인: '개인 참가', 팀: '팀 참가', 둘다: '개인·팀 참가' } as const;

/** 공고 분석 결과 / 공고 상세 메인 카드 */
export function PostingResultCard({ posting, profile }: { posting: Posting; profile: UserProfile | null }) {
  const {
    type,
    tags,
    mode,
    participation,
    organizer,
    title,
    summary,
    link,
    applyStart,
    deadline,
    deadlineType,
    deadlineNote,
    preferred,
    requiredDocuments,
    benefits,
    activityPeriod,
  } = posting;
  const { label: dday, tone } = getDeadlineInfo(deadlineType, deadline);
  const rows = getFitRows(posting, profile);
  const row = (key: FitRow['key']) => rows.find((r) => r.key === key)!;

  const subline = [
    summary,
    participation && PARTICIPATION_TEXT[participation],
    mode && `${mode} 진행`,
  ].filter(Boolean);

  const join = (list: string[]) => (list.length ? list.join(' · ') : null);

  // 지원 자격 · 상세 조건 (4 x 2). matched: 내 정보와 일치하면 파란 배경 + 체크
  const cells: { label: string; value: string | null; matched?: boolean }[] = [
    { label: '학년', value: row('grade').value, matched: !!profile && row('grade').status === 'met' },
    { label: '전공', value: row('major').value, matched: !!profile && row('major').status === 'met' },
    { label: '학력', value: posting.targetGroup, matched: row('education').status === 'met' },
    { label: '접수 시작일', value: applyStart ? formatDate(applyStart) : null },
    { label: '우대 조건', value: join(preferred) },
    { label: '제출 서류', value: join(requiredDocuments) },
    { label: '혜택', value: benefits },
    { label: '활동 기간', value: activityPeriod },
  ];

  return (
    <section className={cx(styles.panel, styles.resultCard)}>
      <div className={styles.resultHead}>
        <div className={styles.resultInfo}>
          <div className={styles.tagRow}>
            <Tag variant="type">{type}</Tag>
            {tags.map((t) => (
              <Tag key={t}>{t}</Tag>
            ))}
            {mode && <Tag variant="attr">{mode}</Tag>}
            {participation && <Tag variant="attr">{participation === '둘다' ? '개인/팀' : participation}</Tag>}
          </div>
          <p className={styles.resultOrganizer}>{organizer ?? '주최 정보 없음'}</p>
          <h1 className={styles.resultTitle}>{title}</h1>
          {subline.length > 0 && <p className={styles.resultSub}>{subline.join(' · ')}</p>}
        </div>
        <div className={styles.resultActions}>
          <span className={styles.squareBtn}>
            <ScrapButton posting={posting} size={18} />
          </span>
          <button
            type="button"
            className={styles.outlineBtn}
            onClick={() => link && openLink(link)}
            disabled={!link}
          >
            <ExternalIcon size={14} />
            원문 보기
          </button>
        </div>
      </div>

      <div className={styles.resultDeadline}>
        <strong className={cx(styles.bigDday, tone === 'urgent' && styles.bigDdayUrgent, (tone === 'closed' || tone === 'neutral') && styles.bigDdayMuted)}>
          {dday}
        </strong>
        <span className={styles.resultDeadlineText}>{formatDeadlineLong(deadlineType, deadline, deadlineNote)}</span>
        <Button variant="light" className={styles.applyBtn} onClick={() => link && openLink(link)} disabled={!link}>
          지원하기
        </Button>
      </div>

      <hr className={styles.divider} />

      <div className={styles.sectionHead}>
        <h2>지원 자격 · 상세 조건</h2>
        {profile && (
          <span className={styles.legend}>
            <CheckCircleIcon size={14} className={styles.checkBlue} />내 정보와 일치
          </span>
        )}
      </div>
      <div className={styles.condGrid}>
        {cells.map((c) => (
          <div key={c.label} className={cx(styles.condCell, c.matched && styles.condMatched)}>
            <span className={styles.condLabel}>{c.label}</span>
            <p className={styles.condValue}>
              {c.value || '정보 없음'}
              {c.matched && <CheckCircleIcon size={14} className={styles.checkBlue} />}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** 우측: 지원 가능 여부 (학년 · 학력 · 전공) */
export function FitPanel({ posting, profile }: { posting: Posting; profile: UserProfile | null }) {
  if (!profile)
    return (
      <section className={cx(styles.panel, styles.railPanel)}>
        <h2 className={styles.fitHeadline}>지원 가능 여부</h2>
        <p className={styles.fitSub}>내 정보를 입력하면 확인할 수 있어요.</p>
      </section>
    );

  const rows = getFitRows(posting, profile);
  const required = rows.filter((r) => r.status === 'met' || r.status === 'unmet');
  const metCount = required.filter((r) => r.status === 'met').length;
  const ok = required.every((r) => r.status === 'met');

  const headline = ok ? '바로 지원할 수 있어요!' : '일부 조건이 부족해요';
  const sub = required.length === 0
    ? '학년·전공 제한이 없는 공고예요'
    : ok
      ? `필수 조건 ${required.length}개를 모두 충족했어요`
      : `필수 조건 ${required.length}개 중 ${metCount}개를 충족했어요`;

  return (
    <section className={cx(styles.panel, styles.railPanel)}>
      <FitBadge status={ok ? 'eligible' : 'partial'} />
      <h2 className={styles.fitHeadline}>{headline}</h2>
      <p className={styles.fitSub}>{sub}</p>
      <hr className={styles.divider} />
      <ul className={styles.fitRows}>
        {rows.map((r) => (
          <li key={r.key}>
            <span className={cx(styles.fitIcon, r.status === 'unmet' && styles.fitIconBad)}>
              {r.status === 'unmet' ? '!' : <CheckIcon size={9} />}
            </span>
            <span className={styles.fitRowLabel}>{r.label}</span>
            <span className={cx(styles.fitRowStatus, r.status !== 'met' && styles.fitRowMuted, r.status === 'unmet' && styles.fitRowBad)}>
              {FIT_ROW_TEXT[r.status]}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 체크 상태를 공고별로 브라우저에 저장 */
function useChecklist(postingId: number) {
  const key = `checklist-${postingId}`;
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? '[]');
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(checked));
    } catch {
      /* 저장 실패는 무시 */
    }
  }, [key, checked]);
  const toggle = (item: string) =>
    setChecked((c) => (c.includes(item) ? c.filter((v) => v !== item) : [...c, item]));
  return { checked, toggle };
}

/** 우측: AI 지원 전략 + 제출 체크리스트 */
export function StrategyPanel({ posting, strategy }: { posting: Posting; strategy: string[] }) {
  const docs = posting.requiredDocuments;
  const { checked, toggle } = useChecklist(posting.id);
  const done = docs.filter((d) => checked.includes(d)).length;

  return (
    <section className={cx(styles.panel, styles.railPanel, styles.strategyPanel)}>
      <div>
        <h2 className={styles.strategyTitle}>
          <SparkleIcon size={20} />
          AI 지원 전략
        </h2>
        {strategy.length > 0 ? (
          <ul className={styles.strategyNote}>
            {strategy.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        ) : (
          <p className={cx(styles.strategyNote, styles.strategyEmpty)}>공고를 분석하면 AI가 지원 전략을 정리해 드려요.</p>
        )}
      </div>

      <div>
        <div className={styles.checkHead}>
          <h2>제출 체크리스트</h2>
          {docs.length > 0 && (
            <span>
              {done} / {docs.length} 완료
            </span>
          )}
        </div>
        {docs.length > 0 ? (
          <ul className={styles.checkItems}>
            {docs.map((d) => {
              const on = checked.includes(d);
              return (
                <li key={d}>
                  <label className={cx(styles.checkItem, on && styles.checkItemDone)}>
                    <input type="checkbox" checked={on} onChange={() => toggle(d)} />
                    <span className={styles.checkBox}>{on && <CheckIcon size={10} />}</span>
                    {d}
                  </label>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={styles.infoNone}>제출 서류 정보가 없어요.</p>
        )}
      </div>
    </section>
  );
}
