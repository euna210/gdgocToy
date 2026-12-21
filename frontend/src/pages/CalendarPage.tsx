import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/common';
import { useToast } from '../components/common/Toast';
import { DeadlineText } from '../components/posting/Badges';
import { deleteSchedule, fetchSchedules } from '../api/schedules';
import { getErrorMessage } from '../api/client';
import { useAsync } from '../hooks/useAsync';
import type { Schedule } from '../types/recommend';
import { formatDate, toYmd } from '../utils/deadline';
import { cx } from '../utils/cx';
import pageStyles from './pages.module.css';
import styles from './extra.module.css';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

// 스크랩한 공고의 마감일 일정을 월별로 보여줌. 일정 클릭 → 공고 상세, ✕ → 일정 삭제
export default function CalendarPage() {
  const navigate = useNavigate();
  const { toast, showToast } = useToast();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1); // 1~12

  const { data, loading, error, reload } = useAsync(() => fetchSchedules(year, month), [year, month]);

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
      reload();
    } catch (e) {
      showToast(getErrorMessage(e));
    }
  };

  // 달력 칸: 앞쪽 빈칸 + 1일 ~ 말일
  const firstDay = new Date(year, month - 1, 1).getDay();
  const lastDate = new Date(year, month, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: lastDate }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);

  const schedules = [...(data ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  const byDate = (ymd: string) => schedules.filter((s) => s.date.slice(0, 10) === ymd);
  const todayYmd = toYmd(today);

  const renderBody = () => {
    if (loading) return <LoadingState message="일정을 불러오는 중이에요" />;
    if (error) return <ErrorState title="일정을 불러오지 못했어요" message={error} onRetry={reload} />;
    return (
      <>
        <section className={styles.panel}>
          <div className={styles.grid}>
            {WEEKDAYS.map((w, i) => (
              <div key={w} className={cx(styles.weekday, i === 0 && styles.sun)}>
                {w}
              </div>
            ))}
            {cells.map((day, i) => {
              if (day === null) return <div key={`e${i}`} className={cx(styles.cell, styles.cellEmpty)} />;
              const ymd = toYmd(new Date(year, month - 1, day));
              return (
                <div key={ymd} className={cx(styles.cell, ymd === todayYmd && styles.today)}>
                  <span className={styles.dayNum}>{day}</span>
                  {byDate(ymd).map((s) => (
                    <div key={s.id} className={styles.event}>
                      <button
                        type="button"
                        className={styles.eventTitle}
                        title={s.title}
                        onClick={() => navigate(`/postings/${s.postingId}`)}
                      >
                        {s.title}
                      </button>
                      <button type="button" className={styles.del} aria-label="일정 삭제" onClick={() => onDelete(s)}>
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </section>

        <h2 className={styles.subTitle}>
          {month}월 마감 일정 ({schedules.length})
        </h2>
        {schedules.length === 0 ? (
          <EmptyState
            title="이번 달 마감 일정이 없어요"
            description="스크랩한 공고의 마감일이 여기에 표시돼요."
          />
        ) : (
          <ul className={styles.list}>
            {schedules.map((s) => (
              <li key={s.id} className={styles.listItem} onClick={() => navigate(`/postings/${s.postingId}`)}>
                <span className={styles.listDate}>{formatDate(s.date)}</span>
                <span className={styles.listTitle}>{s.title}</span>
                <DeadlineText deadlineType="날짜" deadline={s.date} />
                <button
                  type="button"
                  className={styles.del}
                  aria-label="일정 삭제"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(s);
                  }}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  };

  return (
    <div className={pageStyles.container}>
      <div className={styles.head}>
        <h1 className={pageStyles.sectionTitle}>캘린더</h1>
        <div className={styles.monthNav}>
          <button type="button" className={styles.navBtn} onClick={() => move(-1)} aria-label="이전 달">
            ‹
          </button>
          <span className={styles.monthLabel}>
            {year}년 {month}월
          </span>
          <button type="button" className={styles.navBtn} onClick={() => move(1)} aria-label="다음 달">
            ›
          </button>
        </div>
      </div>
      {renderBody()}
      {toast}
    </div>
  );
}
