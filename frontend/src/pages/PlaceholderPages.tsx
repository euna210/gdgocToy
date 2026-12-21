import { useNavigate } from 'react-router-dom';
import { Button, EmptyState } from '../components/common';

// 내정보 → MyPage.tsx, 캘린더 → CalendarPage.tsx 로 분리됨. 여기는 404 화면만 남김
export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <EmptyState title="페이지를 찾을 수 없어요" action={<Button onClick={() => navigate('/')}>홈으로</Button>} />
  );
}
