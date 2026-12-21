import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import OnboardingPage from './pages/OnboardingPage';
import PostingListPage from './pages/PostingListPage';
import PostingDetailPage from './pages/PostingDetailPage';
import AnalysisPage from './pages/AnalysisPage';
import RecommendPage from './pages/RecommendPage';
import MyPage from './pages/MyPage';
import CalendarPage from './pages/CalendarPage';
import { NotFoundPage } from './pages/PlaceholderPages';

// 화면 7개 (IA 기준)
const router = createBrowserRouter([
  { path: '/onboarding', element: <OnboardingPage /> }, // 사용자 정보 입력 (첫 화면)
  {
    element: <AppLayout />, // 공통 레이아웃 (헤더, 네비)
    children: [
      { path: '/', element: <PostingListPage /> }, // 메인 공고 목록
      { path: '/postings/:id', element: <PostingDetailPage /> }, // 공고 상세
      { path: '/analysis', element: <AnalysisPage /> }, // 공고 분석
      { path: '/recommend', element: <RecommendPage /> }, // 맞춤 추천
      { path: '/me', element: <MyPage /> }, // 내정보
      { path: '/calendar', element: <CalendarPage /> }, // 캘린더
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
