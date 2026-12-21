// 공고 상세 / 공고 분석 결과 화면에서 같이 쓰는 블록들 (Figma "4. 공고 상세", "5. 공고 분석")
import { Button, CheckIcon, SparkleIcon, Tag } from '../common';
import { FitBadge, ScrapButton } from './Badges';
import { formatDate, formatDeadline, getDeadlineInfo } from '../../utils/deadline';
import { gradeLabel } from '../../utils/fit';
import type { Posting, PostingExtra } from '../../types/posting';
import type { Fit } from '../../types/recommend';
import { cx } from '../../utils/cx';
import styles from './posting.module.css';

const openLink = (link: string) => window.open(link, '_blank', 'noopener,noreferrer');

const EXTRA_LABELS: Record<keyof PostingExtra, string> = {
  theme: '공모 주제',
  prizeDetail: '시상 내역',
  workLocation: '근무 장소',
  workSchedule: '근무 일정',
  pay: '급여',
  amount: '장학금액',
  selectionCount: '선발 인원',
  gpaRequirement: '학점 조건',
};

/** 메인 카드: 태그 · 주최 · 제목 · 설명 · 원문 보기 · 지원 자격 · 우대/서류/혜택/기간 */
export function PostingMainCard({
  posting,
  showApplyStart,
}: {
  posting: Posting;
  /** 분석 결과 화면에는 "접수 시작일" 박스가 하나 더 있음 */
  showApplyStart?: boolean;
}) {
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
    minGrade,
    maxGrade,
    allowedMajors,
    targetGroup,
    eligibilityText,
    preferred,
    requiredDocuments,
    benefits,
    activityPeriod,
    extra,
  } = posting;

  const qualifications = [
    { label: '학년', value: gradeLabel(minGrade, maxGrade) },
    { label: '전공', value: allowedMajors.length ? allowedMajors.join(', ') : '제한 없음' },
    { label: '지원 대상', value: targetGroup },
    ...(showApplyStart ? [{ label: '접수 시작일', value: formatDate(applyStart) }] : []),
  ];

  const extraItems = extra
    ? (Object.keys(EXTRA_LABELS) as (keyof PostingExtra)[])
        .filter((k) => extra[k] !== undefined && extra[k] !== null && extra[k] !== '')
        .map((k) => `${EXTRA_LABELS[k]}: ${extra[k]}`)
    : [];

  const infoCards = [
    { label: '지원 자격', items: eligibilityText },
    { label: '우대 조건', items: preferred },
    { label: '제출 서류', items: requiredDocuments },
    { label: '혜택', items: [benefits, ...extraItems].filter((v): v is string => Boolean(v)) },
    { label: '활동 기간', items: activityPeriod ? [activityPeriod] : [] },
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
          {participation && <Tag variant="attr">{participation === '둘다' ? '개인/팀' : participation}</Tag>}
        </div>
        <ScrapButton posting={posting} size={24} />
      </div>

      <div className={styles.titleRow}>
        <div>
          <p className={styles.detailHost}>{organizer ?? '주최 정보 없음'}</p>
          <h1 className={styles.detailTitle}>{title}</h1>
          {summary && <p className={styles.detailSummary}>{summary}</p>}
        </div>
        <Button
          variant="light"
          onClick={() => link && openLink(link)}
          disabled={!link}
          className={styles.originalBtn}
        >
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
              <p className={styles.infoNone}>정보 없음</p>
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
  posting: Posting;
  onAddCalendar: () => void;
  bar?: boolean;
}) {
  const { deadlineType, deadline, deadlineNote } = posting;
  const { label } = getDeadlineInfo(deadlineType, deadline);
  const canAdd = deadlineType === '날짜' && Boolean(deadline) && label !== '마감';

  return (
    <section className={cx(styles.deadlinePanel, bar && styles.deadlineBar)}>
      <div className={styles.deadlineHead}>
        <strong className={styles.dday}>{label}</strong>
        <span className={styles.deadlineAt}>{formatDeadline(deadlineType, deadline, deadlineNote)}</span>
      </div>
      <Button variant="white" fullWidth={!bar} onClick={onAddCalendar} disabled={!canAdd}>
        {canAdd ? '캘린더에 마감일 등록' : label === '마감' ? '이미 마감된 공고예요' : '마감일이 없어 등록할 수 없어요'}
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
