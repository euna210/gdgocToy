import { useNavigate, useParams } from 'react-router-dom';
import { Button, ErrorState, LoadingState } from '../components/common';
import { useToast } from '../components/common/Toast';
import {
  DeadlinePanel,
  FitPanel,
  PostingMainCard,
  StrategyBox,
} from '../components/posting/PostingDetailParts';
import { fetchPosting } from '../api/postings';
import { useAsync } from '../hooks/useAsync';
import { useAddToCalendar } from '../hooks/useAddToCalendar';
import { useProfileStore } from '../store/profileStore';
import { computeFit } from '../utils/fit';
import styles from './pages.module.css';

// Figma "4. 공고 상세"
// ※ 디자이너 메모: 상세 화면 대신 카드 클릭 시 공고 원문으로 바로 보내는 안을 검토 중 → 팀 결정 필요
export default function PostingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const postingId = Number(id);
  const profile = useProfileStore((s) => s.profile);
  const addToCalendar = useAddToCalendar();
  const { toast, showToast } = useToast();

  const { data, loading, error, reload } = useAsync(() => fetchPosting(postingId), [postingId]);

  if (loading) return <LoadingState message="공고를 불러오는 중이에요" />;

  // 와이어프레임 "4. 공고 상세_로드 실패"
  if (error || !data)
    return (
      <div className={styles.container}>
        <ErrorState
          title={error?.includes('찾을 수 없') ? '공고를 찾을 수 없어요' : '공고를 불러오지 못했어요'}
          message={error ?? '공고 정보가 없어요.'}
          onRetry={error ? reload : undefined}
        />
        <div className={styles.moreWrap}>
          <Button variant="outline" onClick={() => navigate('/')}>
            목록으로
          </Button>
        </div>
      </div>
    );

  return (
    <div className={styles.container}>
      <div className={styles.detailLayout}>
        <PostingMainCard posting={data} />
        <div className={styles.detailSide}>
          <FitPanel fit={profile ? computeFit(data, profile) : null} />
          <DeadlinePanel posting={data} onAddCalendar={async () => showToast(await addToCalendar(data))} />
        </div>
        <div className={styles.detailFull}>
          {/* 저장된 공고의 전략은 아직 API 가 없어서 빈 상태. AI 연동 후 채우기 */}
          <StrategyBox items={[]} dashed />
        </div>
      </div>
      <div className={styles.moreWrap}>
        <Button variant="outline" className={styles.moreBtn} onClick={() => navigate(-1)}>
          목록으로
        </Button>
      </div>
      {toast}
    </div>
  );
}
