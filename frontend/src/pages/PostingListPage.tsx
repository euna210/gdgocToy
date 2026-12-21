import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Button,
  ChevronDownIcon,
  ChevronRightIcon,
  Chip,
  EditIcon,
  EmptyState,
  ILLUSTS,
  ErrorState,
  Skeleton,
  SparkleIcon,
  Tag,
} from '../components/common';
import { PostingCard } from '../components/posting/PostingCard';
import { DeadlineText } from '../components/posting/Badges';
import { fetchClosingSoon, fetchPostings } from '../api/postings';
import { fetchRecommendations } from '../api/recommend';
import { useAsync } from '../hooks/useAsync';
import { useProfileStore } from '../store/profileStore';
import { CATEGORIES, POSTING_TYPES, type Category, type PostingType, type SortKey } from '../types/posting';
import { cx } from '../utils/cx';
import postingStyles from '../components/posting/posting.module.css';
import styles from './pages.module.css';

const PAGE_SIZE = 8; // 4열 x 2줄, "공고 더보기"로 8개씩 추가

/** 상단 좌측: 오늘의 AI 추천 (3개) */
function AiRecommendBox() {
  const navigate = useNavigate();
  const profile = useProfileStore((s) => s.profile);
  const { data, loading, error, reload } = useAsync(
    () => (profile ? fetchRecommendations() : Promise.resolve([])),
    [profile],
  );

  const renderCards = () => {
    if (loading)
      return [0, 1, 2].map((i) => <Skeleton key={i} style={{ height: 237 }} />);
    // 와이어프레임 "AI추천 분석 오류" 상태
    // Figma "2. 랜딩페이지_AI 분석 오류"
    if (error)
      return (
        <div className={styles.aiError}>
          <img src={ILLUSTS.error} alt="" width={168} height={140} />
          <div>
            <p className={styles.aiErrorTitle}>분석 중 오류가 발생했어요.</p>
            <p className={styles.aiErrorDesc}>잠시 후 다시 시도해 주세요.</p>
            <button type="button" className={styles.aiRetry} onClick={reload}>
              다시 시도
            </button>
          </div>
        </div>
      );
    if (!data || data.length === 0)
      return <p className={styles.aiEmpty}>아직 추천할 공고가 없어요. 관심 분야를 더 추가해 보세요.</p>;
    return data.slice(0, 3).map((r) => (
      <PostingCard
        key={r.posting.id}
        posting={r.posting}
        fit={r.fit}
        compact
        onClick={() => navigate(`/postings/${r.posting.id}`)}
      />
    ));
  };

  const content = renderCards();
  return (
    <section className={styles.aiBox}>
      <div className={styles.aiHead}>
        <div>
          <p className={styles.aiLabel}>
            <SparkleIcon size={23} />
            오늘의 AI 추천
          </p>
          <h2 className={styles.aiTitle}>AI가 내 이력에 맞는 기회를 찾아드려요!</h2>
        </div>
        <Button variant="white" size="sm" onClick={() => navigate('/recommend')}>
          맞춤 공고 모두 보기
        </Button>
      </div>
      {Array.isArray(content) ? <div className={styles.aiCards}>{content}</div> : content}
    </section>
  );
}

/** 상단 우측: 내 정보 + 마감 임박 TOP 3 */
export function ProfileSummary() {
  const navigate = useNavigate();
  const profile = useProfileStore((s) => s.profile);
  const { data: closing } = useAsync(() => fetchClosingSoon(3), []);

  return (
    <aside className={styles.profileCard}>
      <div className={styles.profileHead}>
        <h2 className={styles.profileTitle}>내 정보</h2>
        <button className={styles.editLink} onClick={() => navigate('/onboarding')}>
          <EditIcon size={16} />
          수정
        </button>
      </div>
      {profile && (
        <div className={styles.profileTags}>
          <Tag>{profile.grade}학년</Tag>
          <Tag>{profile.major}</Tag>
          {profile.interests.map((i) => (
            <Tag key={i}>{i}</Tag>
          ))}
          {/* 세부 관심 키워드 */}
          {profile.interestKeywords.map((k) => (
            <Tag key={k} variant="attr">
              #{k}
            </Tag>
          ))}
        </div>
      )}

      <h3 className={styles.topTitle}>마감 임박 TOP 3</h3>
      <ol className={styles.topList}>
        {(closing ?? []).map((p, i) => (
          <li key={p.id} onClick={() => navigate(`/postings/${p.id}`)}>
            <span className={styles.topRank}>{i + 1}</span>
            <Tag variant="type">{p.type}</Tag>
            <DeadlineText deadlineType={p.deadlineType} deadline={p.deadline} />
            <span className={styles.topName}>{p.title}</span>
          </li>
        ))}
      </ol>

      <button className={styles.calendarLink} onClick={() => navigate('/calendar')}>
        마감 일정 캘린더 보기
        <ChevronRightIcon size={12} />
      </button>
    </aside>
  );
}

export default function PostingListPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const keyword = params.get('q') ?? undefined; // 헤더 검색창에서 넘어옴

  const [tag, setTag] = useState<Category | undefined>();
  const [type, setType] = useState<PostingType | undefined>();
  const [sort, setSort] = useState<SortKey>('deadline');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const { data, loading, error, reload } = useAsync(() => {
    setVisible(PAGE_SIZE); // 필터 바뀌면 처음 8개부터
    return fetchPostings({ keyword, tag, type, sort });
  }, [keyword, tag, type, sort]);

  const renderGrid = () => {
    // 와이어프레임 "공고 카드 정보 로딩 중일 때" → 스켈레톤 카드
    if (loading)
      return (
        <div className={postingStyles.grid4}>
          {Array.from({ length: PAGE_SIZE }, (_, i) => (
            <Skeleton key={i} style={{ height: 250 }} />
          ))}
        </div>
      );
    if (error) return <ErrorState message={error} onRetry={reload} />;
    if (!data || data.length === 0)
      return (
        <EmptyState
          title="조건에 맞는 공고가 없어요"
          description="다른 분야나 유형을 선택해 보세요."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setTag(undefined);
                setType(undefined);
                navigate('/');
              }}
            >
              필터 초기화
            </Button>
          }
        />
      );

    return (
      <>
        <div className={postingStyles.grid4}>
          {data.slice(0, visible).map((p) => (
            <PostingCard key={p.id} posting={p} onClick={() => navigate(`/postings/${p.id}`)} />
          ))}
        </div>
        {visible < data.length && (
          <div className={styles.moreWrap}>
            <Button variant="outline" className={styles.moreBtn} onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              공고 더보기
            </Button>
          </div>
        )}
      </>
    );
  };

  return (
    <>
      <div className={styles.blobs} aria-hidden />
      <div className={styles.arc} aria-hidden />
      <div className={styles.container}>
        <div className={styles.landingTop}>
          <AiRecommendBox />
          <ProfileSummary />
        </div>

        <section>
          <div className={styles.browseHead}>
            <h1 className={styles.sectionTitle}>
              공고 <span className={styles.accent}>둘러보기</span>
            </h1>
            {keyword && <p className={styles.resultInfo}>'{keyword}' 검색 결과</p>}

            <div className={styles.filterRow}>
              <div className={styles.filters}>
                <div className={styles.tabs} role="tablist" aria-label="분야">
                  {[undefined, ...CATEGORIES].map((c) => (
                    <button
                      key={c ?? 'all'}
                      role="tab"
                      aria-selected={tag === c}
                      className={cx(styles.tab, tag === c && styles.tabActive)}
                      onClick={() => setTag(c)}
                    >
                      {c ?? '전체'}
                    </button>
                  ))}
                </div>
                <div className={styles.typeChips} role="group" aria-label="공고 유형">
                  <Chip selected={!type} onClick={() => setType(undefined)}>
                    전체
                  </Chip>
                  {POSTING_TYPES.map((t) => (
                    <Chip key={t} selected={type === t} onClick={() => setType(t)}>
                      {t}
                    </Chip>
                  ))}
                </div>
              </div>

              <label className={styles.sort}>
                <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="정렬">
                  <option value="deadline">마감 임박순</option>
                  <option value="latest">최신 등록순</option>
                </select>
                <ChevronDownIcon size={10} />
              </label>
            </div>
          </div>

          {renderGrid()}
        </section>
      </div>
    </>
  );
}
