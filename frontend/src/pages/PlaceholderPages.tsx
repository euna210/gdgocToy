import { useNavigate } from 'react-router-dom';
import { Button, EmptyState } from '../components/common';
import { useProfileStore } from '../store/profileStore';
import styles from './pages.module.css';

// 내정보·캘린더는 와이어프레임만 있고 디자인이 "작업 중" 섹션에 아직 없어서 자리만 잡아둠

export function MyPage() {
  const navigate = useNavigate();
  const clearProfile = useProfileStore((s) => s.clearProfile);
  return (
    <div className={styles.container}>
      <h1 className={styles.sectionTitle}>내 정보</h1>
      <EmptyState
        title="디자인 확정 후 구현 예정"
        action={
          <Button variant="light" onClick={() => navigate('/onboarding')}>
            내 정보 수정
          </Button>
        }
      />
      <Button variant="ghost" size="sm" onClick={clearProfile}>
        (개발용) 프로필 초기화
      </Button>
    </div>
  );
}

export function CalendarPage() {
  return (
    <div className={styles.container}>
      <h1 className={styles.sectionTitle}>캘린더</h1>
      <EmptyState title="디자인 확정 후 구현 예정" />
    </div>
  );
}

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <EmptyState title="페이지를 찾을 수 없어요" action={<Button onClick={() => navigate('/')}>홈으로</Button>} />
  );
}
