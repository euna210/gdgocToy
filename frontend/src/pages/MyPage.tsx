import { useNavigate } from 'react-router-dom';
import { Button, EmptyState, ErrorState, Skeleton, Tag } from '../components/common';
import { PostingCard } from '../components/posting/PostingCard';
import { fetchScraps } from '../api/scraps';
import { useAsync } from '../hooks/useAsync';
import { useProfileStore } from '../store/profileStore';
import postingStyles from '../components/posting/posting.module.css';
import pageStyles from './pages.module.css';
import styles from './extra.module.css';

// 정보 관리: 프로필 확인·수정 + 스크랩한 공고 목록
export default function MyPage() {
  const navigate = useNavigate();
  const profile = useProfileStore((s) => s.profile);
  const clearProfile = useProfileStore((s) => s.clearProfile);
  const { data: scraps, loading, error, reload } = useAsync(() => fetchScraps(), []);

  if (!profile) return null; // AppLayout 이 정보 입력 화면으로 보냄

  const renderScraps = () => {
    if (loading)
      return (
        <div className={postingStyles.grid3}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} style={{ height: 250 }} />
          ))}
        </div>
      );
    if (error) return <ErrorState title="스크랩 목록을 불러오지 못했어요" message={error} onRetry={reload} />;
    if (!scraps || scraps.length === 0)
      return (
        <EmptyState
          title="아직 스크랩한 공고가 없어요"
          description="공고 카드의 ☆을 누르면 여기에 모아볼 수 있어요."
          action={
            <Button variant="light" onClick={() => navigate('/')}>
              공고 둘러보기
            </Button>
          }
        />
      );
    return (
      <div className={postingStyles.grid3}>
        {scraps.map((p) => (
          <PostingCard
            key={p.id}
            posting={p}
            onClick={() => navigate(`/postings/${p.id}`)}
            onScrapChange={(scrapped) => !scrapped && reload()} // 취소하면 목록에서 빼기
          />
        ))}
      </div>
    );
  };

  return (
    <div className={pageStyles.container}>
      <div className={styles.head}>
        <h1 className={pageStyles.sectionTitle}>내 정보</h1>
        <Button variant="light" onClick={() => navigate('/onboarding')}>
          내 정보 수정
        </Button>
      </div>

      <section className={styles.panel}>
        <div className={styles.infoRows}>
          <span className={styles.infoKey}>학년 · 전공</span>
          <span>
            {profile.grade}학년 · {profile.major}
          </span>

          <span className={styles.infoKey}>관심 분야</span>
          <div className={styles.tagWrap}>
            {profile.interests.map((i) => (
              <Tag key={i}>{i}</Tag>
            ))}
          </div>

          <span className={styles.infoKey}>세부 키워드</span>
          <div className={styles.tagWrap}>
            {profile.interestKeywords.length ? (
              profile.interestKeywords.map((k) => (
                <Tag key={k} variant="attr">
                  #{k}
                </Tag>
              ))
            ) : (
              <span className={styles.muted}>입력하지 않았어요</span>
            )}
          </div>

          <span className={styles.infoKey}>희망 공고 유형</span>
          <div className={styles.tagWrap}>
            {profile.preferredTypes.length ? (
              profile.preferredTypes.map((t) => (
                <Tag key={t} variant="type">
                  {t}
                </Tag>
              ))
            ) : (
              <span className={styles.muted}>전체</span>
            )}
          </div>

          <span className={styles.infoKey}>수상/활동 이력</span>
          <span className={profile.activities ? undefined : styles.muted}>
            {profile.activities || '입력하지 않았어요'}
          </span>
        </div>
      </section>

      <h2 className={styles.subTitle}>스크랩한 공고 {scraps ? `(${scraps.length})` : ''}</h2>
      {renderScraps()}

      <div className={pageStyles.moreWrap}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (window.confirm('이 브라우저에 저장된 내 정보를 지우고 처음부터 다시 입력할까요?')) clearProfile();
          }}
        >
          처음부터 다시 시작하기
        </Button>
      </div>
    </div>
  );
}
