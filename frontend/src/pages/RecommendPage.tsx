import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Chip, ErrorState, IllustState, Skeleton, Tag } from '../components/common';
import { PostingCard } from '../components/posting/PostingCard';
import { fetchRecommendations } from '../api/recommend';
import { useAsync } from '../hooks/useAsync';
import { useProfileStore } from '../store/profileStore';
import { POSTING_TYPES, type PostingType } from '../types/posting';
import postingStyles from '../components/posting/posting.module.css';
import styles from './pages.module.css';

const PAGE_SIZE = 6; // 3열 x 2줄

export default function RecommendPage() {
  const navigate = useNavigate();
  const profile = useProfileStore((s) => s.profile);
  const [type, setType] = useState<PostingType | undefined>();
  const [visible, setVisible] = useState(PAGE_SIZE);

  // 유형 필터는 서버(?type=)에서 처리. 프로필이 바뀌면 다시 요청
  const { data, loading, error, reload } = useAsync(
    () => (profile ? fetchRecommendations(type) : Promise.resolve([])),
    [profile, type],
  );

  const list = useMemo(() => data ?? [], [data]);

  const renderBody = () => {
    if (loading)
      return (
        <div className={postingStyles.grid3}>
          {Array.from({ length: PAGE_SIZE }, (_, i) => (
            <Skeleton key={i} style={{ height: 340 }} />
          ))}
        </div>
      );
    if (error) return <ErrorState title="AI 추천을 불러오지 못했어요" message={error} onRetry={reload} />;
    // Figma "3. 맞춤 추천_공고 없을 시"
    if (list.length === 0)
      return (
        <section className={styles.emptyPanel}>
          <IllustState
            name="empty"
            title="조건에 맞는 공고가 없어요."
            description="정보를 수정하거나 공고 유형을 다시 설정해 보세요."
            action={
              <Button variant="primary" size="sm" className={styles.emptyBtn} onClick={() => navigate('/me')}>
                내 정보 수정하기
              </Button>
            }
          />
        </section>
      );

    return (
      <>
        <div className={postingStyles.grid3}>
          {list.slice(0, visible).map(({ posting, fit, reason }) => (
            <PostingCard
              key={posting.id}
              posting={posting}
              fit={fit}
              reason={reason ?? null} // 추천 이유 자리: AI 재랭킹 결과가 붙으면 채워짐
              onClick={() => navigate(`/postings/${posting.id}`)}
            />
          ))}
        </div>
        {visible < list.length && (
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
        <div className={styles.recHead}>
          <h1 className={styles.sectionTitle}>
            <span className={styles.accent}>나에게 맞는</span> 공고
          </h1>
          {profile && (
            <p className={styles.recMeta}>
              <Tag>{profile.grade}학년</Tag>
              <Tag>{profile.major}</Tag>
              {profile.interests.map((i) => (
                <Tag key={i}>{i}</Tag>
              ))}
              {profile.interestKeywords.map((k) => (
                <Tag key={k} variant="attr">
                  #{k}
                </Tag>
              ))}
              <span>조건에 맞는 공고를 선정했어요.</span>
            </p>
          )}
          <div className={styles.chips} role="group" aria-label="공고 유형">
            <Chip
              selected={!type}
              onClick={() => {
                setType(undefined);
                setVisible(PAGE_SIZE);
              }}
            >
              전체
            </Chip>
            {POSTING_TYPES.map((t) => (
              <Chip
                key={t}
                selected={type === t}
                onClick={() => {
                  setType(t);
                  setVisible(PAGE_SIZE);
                }}
              >
                {t}
              </Chip>
            ))}
          </div>
        </div>
        {renderBody()}
      </div>
    </>
  );
}
