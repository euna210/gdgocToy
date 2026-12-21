import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, IllustState, LoadingState } from '../components/common';
import { FitPanel, PostingResultCard, StrategyPanel } from '../components/posting/PostingDetailParts';
import { fetchPosting } from '../api/postings';
import { useAsync } from '../hooks/useAsync';
import { useProfileStore } from '../store/profileStore';
import { useToast } from '../components/common/Toast';
import { isClosed } from '../utils/deadline';
import { loadStrategy } from '../utils/strategy';
import postingStyles from '../components/posting/posting.module.css';
import styles from './pages.module.css';

// 공고 상세: Figma "5. 공고 분석" 결과 영역과 같은 레이아웃
export default function PostingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const postingId = Number(id);
  const profile = useProfileStore((s) => s.profile);

  const { data, loading, error, reload } = useAsync(() => fetchPosting(postingId), [postingId]);
  const { toast, showToast } = useToast();

  // Figma "Toast/마감된 공고": 이미 마감된 공고에 들어오면 알림
  useEffect(() => {
    if (data && isClosed(data.deadlineType, data.deadline)) showToast('이미 마감된 공고예요', 'error');
  }, [data, showToast]);

  if (loading) return <LoadingState message="공고를 불러오는 중이에요" />;

  if (error || !data) {
    const notFound = error?.includes('찾을 수 없');
    return (
      <div className={styles.wideContainer}>
        <section className={`${postingStyles.panel} ${styles.statePanel}`}>
          <IllustState
            name={notFound ? 'empty' : 'error'}
            title={notFound ? '공고를 찾을 수 없어요' : '공고를 불러오지 못했어요'}
            description={error ?? '공고 정보가 없어요.'}
            action={
              notFound ? (
                <Button variant="dark" className={styles.retryBtn} onClick={() => navigate('/')}>
                  목록으로
                </Button>
              ) : (
                <Button variant="dark" className={styles.retryBtn} onClick={reload}>
                  다시 시도
                </Button>
              )
            }
          />
        </section>
      </div>
    );
  }

  return (
    <div className={styles.wideContainer}>
      <div className={postingStyles.resultLayout}>
        <PostingResultCard posting={data} profile={profile} />
        <div className={postingStyles.rail}>
          <FitPanel posting={data} profile={profile} />
          <StrategyPanel posting={data} strategy={loadStrategy(data.id)} />
        </div>
      </div>
      {toast}
    </div>
  );
}
