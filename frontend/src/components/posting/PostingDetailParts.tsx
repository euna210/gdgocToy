// 공고 상세 / 공고 분석 결과 화면에서 같이 쓰는 블록들 (Figma "4. 공고 상세", "5. 공고 분석")
import { Button, CheckIcon, SparkleIcon, Tag } from '../common';
import { FitBadge, ScrapButton } from './Badges';
import { formatDate, formatDeadline, getDeadlineInfo } from '../../utils/deadline';
import type { AnalyzedPosting } from '../../types/posting';
import type { Fit } from '../../types/recommend';
import { cx } from '../../utils/cx';
import styles from './posting.module.css';

const openLink = (link: string) => window.open(link, '_blank', 'noopener,noreferrer');

/** 메인 카드: 태그 · 주최 · 제목 · 설명 · 원문 보기 · 지원 자격 · 우대/서류/혜택/기간 */
export function PostingMainCard({
  posting,
  scrapId,
  showApplyStart,
}: {
  posting: AnalyzedPosting;
  /** 저장된 공고일 때만 스크랩 가능 */
  scrapId?: number;
  /** 분석 결과 화면에는 "접수 시작일" 박스가 하나 더 있음 */
  showApplyStart?: boolean;
}) {
  const { type, tags, mode, unit, host, title, summary, link, applyStart, details } = posting;
  const { eligibility } = details;

  const qualifications = [
    { label: '학년', value: eligibility.grade },
    { label: '전공', value: eligibility.major },
    { label: '학력', value: eligibility.education },
    ...(showApplyStart ? [{ label: '접수 시작일', value: formatDate(applyStart) }] : []),
  ];

  const infoCards = [
    { label: '우대 조건', items: details.preferences },
    { label: '제출 서류', items: details.documents },
    { label: '혜택', items: details.benefits },
    {
      label: '활동 기간',
      items: details.activityPeriod ? details.activityPeriod.split(' ~ ').map((v, i) => (i ? `~ ${v}` : v)) : [],
    },
  ];

  return (
    <section className={cx(styles.panel, styles.mainCard)}>
      <div className={styles.cardTop}>
        <div className={styles.tagRow}>
          <Tag variant="type">{type}</Tag>
          {tags.map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
          {mode && <Tag variant="attr">{mode}</Tag>}
          {unit && <Tag variant="attr">{unit}</Tag>}
        </div>
        {scrapId !== undefined && <ScrapButton id={scrapId} size={24} />}
      </div>

      <div className={styles.titleRow}>
        <div>
          <p className={styles.detailHost}>{host}</p>
          <h1 className={styles.detailTitle}>{title}</h1>
          <p className={styles.detailSummary}>{summary}</p>
        </div>
        <Button variant="light" onClick={() => openLink(link)} className={styles.originalBtn}>
          원문 보기
        </Button>
      </div>

      <h2 className={styles.blockTitle}>지원 자격</h2>
      <div className={cx(styles.qualGrid, showApplyStart && styles.qualGrid4)}>
        {qualifications.map((q) => (
          <div key={q.label} className={styles.qualBox}>
            <span className={styles.qualLabel}>{q.label}</span>
            <p className={styles.qualValue}>{q.value || '정보 없음'}</p>
          </div>
        ))}
      </div>

      <div className={styles.infoGrid}>
        {infoCards.map((c) => (
          <div key={c.label} className={styles.infoCard}>
            <h3 className={styles.infoLabel}>{c.label}</h3>
            {c.items.length > 0 ? (
              <ul className={styles.infoList}>
                {c.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className={styles.infoNone}>없음</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/** 지원 가능 여부 패널. horizontal: 분석 화면처럼 충족/부족을 좌우로 배치 */
export function FitPanel({ fit, horizontal }: { fit: Fit | null; horizontal?: boolean }) {
  return (
    <section className={cx(styles.panel, styles.fitPanel)}>
      <h2 className={styles.panelTitle}>지원 가능 여부</h2>
      {fit ? (
        <>
          <FitBadge status={fit.status} />
          <div className={cx(styles.fitLists, horizontal && styles.fitListsRow)}>
            <div>
              <h3 className={styles.fitSubTitle}>충족한 조건</h3>
              {fit.met.length ? (
                <ul className={styles.checkList}>
                  {fit.met.map((m) => (
                    <li key={m}>
                      <span className={styles.checkDot}>
                        <CheckIcon size={9} />
                      </span>
                      {m}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.infoNone}>없음</p>
              )}
            </div>
            <div>
              <h3 className={styles.fitSubTitle}>부족한 조건</h3>
              {fit.unmet.length ? (
                <ul className={cx(styles.checkList, styles.unmetList)}>
                  {fit.unmet.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              ) : (
                <p className={styles.infoNone}>없음</p>
              )}
            </div>
          </div>
        </>
      ) : (
        <p className={styles.infoNone}>내 정보를 입력하면 지원 가능 여부를 알려드려요.</p>
      )}
    </section>
  );
}

/** D-day 패널 + 캘린더에 마감일 등록. bar: 분석 화면의 가로형 */
export function DeadlinePanel({
  posting,
  onAddCalendar,
  bar,
}: {
  posting: AnalyzedPosting;
  onAddCalendar: () => void;
  bar?: boolean;
}) {
  const { deadlineType, applyEnd } = posting;
  const { label } = getDeadlineInfo(deadlineType, applyEnd);
  const canAdd = deadlineType === 'date' && Boolean(applyEnd);

  return (
    <section className={cx(styles.deadlinePanel, bar && styles.deadlineBar)}>
      <div className={styles.deadlineHead}>
        <strong className={styles.dday}>{label}</strong>
        <span className={styles.deadlineAt}>{formatDeadline(deadlineType, applyEnd)}</span>
      </div>
      <Button variant="white" fullWidth={!bar} onClick={onAddCalendar} disabled={!canAdd}>
        캘린더에 마감일 등록
      </Button>
    </section>
  );
}

/** AI 지원 전략 · 체크리스트 */
export function StrategyBox({ items, dashed }: { items: string[]; dashed?: boolean }) {
  return (
    <section className={cx(styles.panel, styles.strategy, dashed && styles.strategyDashed)}>
      <h2 className={styles.strategyTitle}>
        <SparkleIcon size={20} />
        AI 지원 전략 · 체크리스트
      </h2>
      {items.length > 0 ? (
        <ul className={styles.strategyList}>
          {items.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      ) : (
        <p className={styles.strategyEmpty}>지원 전략을 준비 중이에요.</p>
      )}
    </section>
  );
}
