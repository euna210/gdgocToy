import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorState, ExternalIcon, LoadingState, Tag } from '../components/common';
import { useToast } from '../components/common/Toast';
import { deleteSchedule, fetchSchedules } from '../api/schedules';
import { fetchPosting } from '../api/postings';
import { getErrorMessage } from '../api/client';
import { useAsync } from '../hooks/useAsync';
import type { Posting } from '../types/posting';
import type { Schedule } from '../types/recommend';
import { getDeadlineInfo, parseDate, toYmd } from '../utils/deadline';
import { cx } from '../utils/cx';
import styles from './calendar.module.css';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const MAX_EVENTS = 2; // 칸 하나에 보이는 일정 수 (넘으면 "+N개 더보기")

const pad = (n: number) => String(n).padStart(2, '0');

/** 선택한 날짜 패널의 공고 1건 (상세 정보는 공고 API 로 조회) */
function DayItem({ schedule, onDelete }: { schedule: Schedule; onDelete: (s: Schedule) => void }) {
  const navigate = useNavigate();
  const { data: p } = useAsync<Posting | null>(() => fetchPosting(schedule.postingId).catch(() => null), [schedule.postingId]);
  const sub = p ? [p.organizer, p.summary].filter(Boolean).join(' · ') : '';

  return (
    <div className={styles.dayItem}>
      {p && (
        <div className={styles.tags}>
          <Tag variant="type">{p.type}</Tag>
          {p.tags.slice(0, 1).map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
          {p.mode && <Tag variant="attr">{p.mode}</Tag>}
        </div>
      )}
      <div>
        <p className={styles.itemTitle} onClick={() => navigate(`/postings/${schedule.postingId}`)}>
          {p?.title ?? schedule.title}
        </p>
        {sub && <p className={styles.itemSub}>{sub}</p>}
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.smallBtn}
          disabled={!p?.link}
          onClick={() => p?.link && window.open(p.link, '_blank', 'noopener,noreferrer')}
        >
          <ExternalIcon size={14} />
          원문 보기
        </button>
        <button type="button" className={cx(styles.smallBtn, styles.danger)} onClick={() => onDelete(schedule)}>
          일정 삭제
        </button>
      </div>
    </div>
  );
}

// Figma "6. 캘린더": 스크랩한 공고의 마감일을 월별로 보여줌
export default function CalendarPage() {
  const navigate = useNavigate();
  const { toast, showToast } = useToast();
  const today = new Date();
  const todayYmd = toYmd(today);
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1); // 1~12
  const [selected, setSelected] = useState(todayYmd);
  const [tick, setTick] = useState(0); // 삭제 후 다시 불러오기

  const { data, loading, error, reload } = useAsync(() => fetchSchedules(year, month), [year, month, tick]);

  // 다가오는 마감: 이번 달 + 다음 달 일정 중 오늘 이후 3개
  const { data: upcomingRaw } = useAsync(async () => {
    const next = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    const [a, b] = await Promise.all([
      fetchSchedules(today.getFullYear(), today.getMonth() + 1),
      fetchSchedules(next.getFullYear(), next.getMonth() + 1),
    ]);
    return [...a, ...b];
  }, [tick]);

  const upcoming = useMemo(
    () =>
      (upcomingRaw ?? [])
        .filter((s) => s.date.slice(0, 10) >= todayYmd)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 3),
    [upcomingRaw, todayYmd],
  );

  const move = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  };

  const onDelete = async (s: Schedule) => {
    if (!window.confirm(`'${s.title}' 일정을 삭제할까요? (스크랩은 유지돼요)`)) return;
    try {
      await deleteSchedule(s.id);
      showToast('일정을 삭제했어요.');
      setTick((t) => t + 1);
    } catch (e) {
      showToast(getErrorMessage(e), 'error');
    }
  };

  // 달력 칸: 앞뒤 달 날짜까지 채워서 주 단위로
  const first = new Date(year, month - 1, 1);
  const start = new Date(year, month - 1, 1 - first.getDay());
  const lastDate = new Date(year, month, 0).getDate();
  const weeks = Math.ceil((first.getDay() + lastDate) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));

  const byDate = (ymd: string) =>
    (data ?? []).filter((s) => s.date.slice(0, 10) === ymd).sort((a, b) => a.title.localeCompare(b.title));
  const selectedItems = byDate(selected);
  const sel = parseDate(selected);
  const selLabel = `${sel.getMonth() + 1}월 ${sel.getDate()}일 (${WEEKDAYS[sel.getDay()]})`;
  const selDesc = selectedItems.length
    ? selected === todayYmd
      ? '오늘 마감되는 공고예요.'
      : selected < todayYmd
        ? '이 날 마감된 공고예요.'
        : '이 날 마감되는 공고예요.'
    : '이 날은 마감 일정이 없어요.';

  return (
    <div className={styles.wrap}>
      <div className={styles.monthNav}>
        <button type="button" className={styles.navBtn} onClick={() => move(-1)} aria-label="이전 달">
          ‹
        </button>
        <h1 className={styles.monthTitle}>
          {year}년 {month}월
        </h1>
        <button type="button" className={styles.navBtn} onClick={() => move(1)} aria-label="다음 달">
          ›
        </button>
      </div>

      <div className={styles.layout}>
        <section className={styles.calendar}>
          <div className={styles.weekHead}>
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          {loading ? (
            <LoadingState message="일정을 불러오는 중이에요" />
          ) : error ? (
            <ErrorState title="일정을 불러오지 못했어요" message={error} onRetry={reload} />
          ) : (
            <div className={styles.grid}>
              {days.map((d) => {
                const ymd = toYmd(d);
                const inMonth = d.getMonth() === month - 1;
                const items = inMonth ? byDate(ymd) : [];
                return (
                  <div
                    key={ymd}
                    role="button"
                    tabIndex={0}
                    className={cx(
                      styles.cell,
                      !inMonth && styles.otherMonth,
                      ymd === todayYmd && styles.today,
                      ymd === selected && styles.selected,
                    )}
                    onClick={() => setSelected(ymd)}
                    onKeyDown={(e) => e.key === 'Enter' && setSelected(ymd)}
                  >
                    <span className={styles.dayNum}>{d.getDate()}</span>
                    {items.slice(0, MAX_EVENTS).map((s) => (
                      <span key={s.id} className={cx(styles.event, ymd < todayYmd && styles.eventPast)} title={s.title}>
                        {s.title}
                      </span>
                    ))}
                    {items.length > MAX_EVENTS && <span className={styles.more}>+{items.length - MAX_EVENTS}개 더보기</span>}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <aside className={styles.side}>
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>{selLabel}</h2>
            <p className={styles.panelDesc}>{selDesc}</p>
            {selectedItems.map((s) => (
              <DayItem key={s.id} schedule={s} onDelete={onDelete} />
            ))}
          </section>

          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>다가오는 마감</h2>
            <hr className={styles.divider} />
            {upcoming.length ? (
              <ul className={styles.upcoming}>
                {upcoming.map((s) => {
                  const d = parseDate(s.date);
                  return (
                    <li key={s.id} onClick={() => navigate(`/postings/${s.postingId}`)}>
                      <span className={styles.upDday}>{getDeadlineInfo('날짜', s.date).label}</span>
                      <div>
                        <p className={styles.upTitle}>{s.title.replace(/ 마감$/, '')}</p>
                        <p className={styles.upDate}>
                          {pad(d.getMonth() + 1)}.{pad(d.getDate())} 마감
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={styles.empty}>스크랩한 공고의 마감일이 여기에 표시돼요.</p>
            )}
          </section>
        </aside>
      </div>
      {toast}
    </div>
  );
}
