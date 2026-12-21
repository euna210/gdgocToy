import { useState, type FormEvent } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, SearchIcon } from '../components/common';
import { useProfileStore } from '../store/profileStore';
import { cx } from '../utils/cx';
import logoNavy from '../assets/figma/logo-navy.svg';
import logoWhite from '../assets/figma/logo-white.svg';
import styles from './layout.module.css';

// 디자인 헤더 순서: 공고 찾기 · 공고 분석 · 맞춤 추천 · 캘린더 · 내 정보
const NAV_ITEMS = [
  { to: '/', label: '공고 찾기', end: true },
  { to: '/analysis', label: '공고 분석' },
  { to: '/recommend', label: '맞춤 추천' },
  { to: '/calendar', label: '캘린더' },
  { to: '/me', label: '내 정보' },
];

/** fitcok 로고 (Figma "fitcok 로고 A"). 파란 헤더에서는 흰색 */
export function Brand({ white }: { white?: boolean }) {
  return (
    <Link to="/" className={styles.brand} aria-label="fitcok 홈">
      <img src={white ? logoWhite : logoNavy} alt="fitcok" width={124} height={38} />
    </Link>
  );
}

function Header() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [keyword, setKeyword] = useState(params.get('q') ?? '');

  // 검색하면 공고 찾기 화면으로 이동 (?q=키워드)
  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = keyword.trim();
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
  };

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Brand />
        <nav className={styles.nav}>
          {NAV_ITEMS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cx(styles.navLink, isActive && styles.active)}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <form className={styles.search} onSubmit={onSearch} role="search">
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="공모전 · 인턴십 · 장학금을 검색해 보세요"
            aria-label="공고 검색"
          />
          <button type="submit" className={styles.searchBtn} aria-label="검색">
            <SearchIcon />
          </button>
        </form>
        <Button variant="light" className={styles.profileBtn} onClick={() => navigate('/onboarding')}>
          내 정보 수정
        </Button>
      </div>
    </header>
  );
}

/** 첫 화면용 파란 헤더 (로고만) */
export function BlueHeader() {
  return (
    <header className={cx(styles.header, styles.headerBlue)}>
      <div className={styles.headerInner}>
        <Brand white />
      </div>
    </header>
  );
}

/** 공통 레이아웃. 프로필이 없으면 첫 화면(정보 입력)으로 보냄 */
export function AppLayout() {
  const profile = useProfileStore((s) => s.profile);
  const { pathname } = useLocation();
  if (!profile) return <Navigate to="/onboarding" replace />;
  // 공고 찾기·맞춤 추천은 회색 배경, 나머지 화면은 연한 파란 배경 (Figma 기준)
  const blue = pathname !== '/' && pathname !== '/recommend';

  return (
    <>
      <Header />
      <main className={cx(styles.main, blue && styles.mainBlue)}>
        <Outlet />
      </main>
    </>
  );
}
