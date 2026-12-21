import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, ChevronDownIcon, Chip, ErrorState, FieldWrap, IllustState, Input, Skeleton, Tag, TextArea } from '../components/common';
import { useToast } from '../components/common/Toast';
import { ScrapButton } from '../components/posting/Badges';
import { fetchScraps } from '../api/scraps';
import { updateProfile } from '../api/profile';
import { getErrorMessage } from '../api/client';
import { useAsync } from '../hooks/useAsync';
import { useProfileStore } from '../store/profileStore';
import { CATEGORIES, POSTING_TYPES, type Posting, type PostingType, type SortKey } from '../types/posting';
import { GRADES, type Grade, type ProfileInput, type UserProfile } from '../types/profile';
import { getDeadlineInfo, parseDate } from '../utils/deadline';
import { parseKeywords, toggle } from '../utils/profile';
import { cx } from '../utils/cx';
import pageStyles from './pages.module.css';
import styles from './mypage.module.css';

/** 왼쪽: 내 프로필 바로 수정 (PUT /api/profiles/me) */
function ProfileCard({ profile }: { profile: UserProfile }) {
  const setProfile = useProfileStore((s) => s.setProfile);
  const { toast, showToast } = useToast();
  const [grade, setGrade] = useState<Grade>(profile.grade);
  const [major, setMajor] = useState(profile.major);
  const [interests, setInterests] = useState(profile.interests);
  const [preferredTypes, setPreferredTypes] = useState(profile.preferredTypes);
  const [activities, setActivities] = useState(profile.activities ?? '');
  const [keywords, setKeywords] = useState(profile.interestKeywords.join(', '));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const canSave = major.trim().length > 0 && interests.length > 0;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    const input: ProfileInput = {
      grade,
      major: major.trim(),
      interests,
      interestKeywords: parseKeywords(keywords),
      preferredTypes,
      activities: activities.trim() || null,
    };
    setSaving(true);
    setError('');
    try {
      setProfile(await updateProfile(profile.id, input));
      showToast('저장했어요. 맞춤 추천에 새로 반영돼요.');
    } catch (err) {
      setError(getErrorMessage(err));
      showToast('저장하지 못했어요. 다시 시도해 주세요', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className={styles.card} onSubmit={onSubmit} noValidate>
      <h2 className={styles.cardTitle}>내 프로필</h2>
      <FieldWrap label="학년" required>
        <div className={styles.chips} role="group" aria-label="학년">
          {GRADES.map((g) => (
            <Chip key={g} selected={grade === g} onClick={() => setGrade(g)}>
              {g}학년
            </Chip>
          ))}
        </div>
      </FieldWrap>
      <Input label="전공" required value={major} onChange={(e) => setMajor(e.target.value)} placeholder="예: 컴퓨터공학" />
      <FieldWrap label="관심 분야" required labelNote="(복수선택)">
        <div className={styles.chips} role="group" aria-label="관심 분야">
          {CATEGORIES.map((c) => (
            <Chip key={c} selected={interests.includes(c)} onClick={() => setInterests(toggle(interests, c))}>
              {c}
            </Chip>
          ))}
        </div>
      </FieldWrap>
      <FieldWrap label="희망 공고 유형" labelNote="(선택)">
        <div className={styles.chips} role="group" aria-label="희망 공고 유형">
          {POSTING_TYPES.map((t) => (
            <Chip key={t} selected={preferredTypes.includes(t)} onClick={() => setPreferredTypes(toggle(preferredTypes, t))}>
              {t}
            </Chip>
          ))}
        </div>
      </FieldWrap>
      <TextArea
        label="수상/활동 이력"
        labelNote="(선택)"
        value={activities}
        onChange={(e) => setActivities(e.target.value)}
        placeholder="예: 교내 해커톤 참가, 프로젝트 2개"
      />
      <TextArea
        label="관심 키워드"
        labelNote="(선택)"
        value={keywords}
        onChange={(e) => setKeywords(e.target.value)}
        placeholder="예: AI, 백엔드, 해커톤 (쉼표로 구분, 최대 5개)"
      />
      <div className={styles.save}>
        {error && <p className={styles.formError}>{error}</p>}
        <p className={styles.saveNote}>*저장하면 맞춤 추천에 새로 반영돼요</p>
        <Button type="submit" size="lg" className={styles.saveBtn} disabled={!canSave || saving}>
          {saving ? '저장 중...' : '맞춤 공고 추천 받기'}
        </Button>
      </div>
      {toast}
    </form>
  );
}

/** 오른쪽: 스크랩한 공고 한 줄 */
function ScrapRow({ posting, onRemoved }: { posting: Posting; onRemoved: () => void }) {
  const navigate = useNavigate();
  const { label, tone } = getDeadlineInfo(posting.deadlineType, posting.deadline);
  const sub = [posting.organizer, posting.summary].filter(Boolean).join(' · ');
  return (
    <article className={styles.row} onClick={() => navigate(`/postings/${posting.id}`)}>
      <div className={styles.info}>
        <div className={styles.tags}>
          <Tag variant="type">{posting.type}</Tag>
          {posting.tags.slice(0, 1).map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
          {posting.mode && <Tag variant="attr">{posting.mode}</Tag>}
        </div>
        <div>
          <h3 className={styles.rowTitle}>{posting.title}</h3>
          {sub && <p className={styles.rowSub}>{sub}</p>}
        </div>
      </div>
      <div className={styles.meta}>
        <span className={cx(styles.dday, tone === 'closed' && styles.ddayClosed)}>
          {label === '상시모집' ? '상시' : label === '마감 미정' ? '미정' : label}
        </span>
        <ScrapButton posting={{ ...posting, scrapped: true }} size={20} onChange={(on) => !on && onRemoved()} />
      </div>
    </article>
  );
}

// Figma "7. 내정보"
export default function MyPage() {
  const navigate = useNavigate();
  const profile = useProfileStore((s) => s.profile);
  const [type, setType] = useState<PostingType | undefined>();
  const [sort, setSort] = useState<SortKey>('deadline');
  const { data, loading, error, reload } = useAsync(() => fetchScraps(), []);

  const list = useMemo(() => {
    const rank = (p: Posting) => (p.deadlineType === '날짜' && p.deadline ? parseDate(p.deadline).getTime() : Number.MAX_SAFE_INTEGER);
    return (data ?? [])
      .filter((p) => !type || p.type === type)
      .sort((a, b) => (sort === 'deadline' ? rank(a) - rank(b) : b.createdAt.localeCompare(a.createdAt)));
  }, [data, type, sort]);

  if (!profile) return null; // AppLayout 이 정보 입력 화면으로 보냄

  const renderList = () => {
    if (loading)
      return (
        <div className={styles.list}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} style={{ height: 120 }} />
          ))}
        </div>
      );
    if (error) return <ErrorState title="스크랩 목록을 불러오지 못했어요" message={error} onRetry={reload} />;
    if (list.length === 0)
      return (
        <div className={styles.empty}>
          <IllustState
            name="noScrap"
            title={data?.length ? '이 유형의 스크랩이 없어요' : '아직 스크랩한 공고가 없어요'}
            description="관심 있는 공고의 ☆를 눌러 모아 보세요."
            action={
              <Button variant="light" onClick={() => navigate('/')}>
                공고 둘러보기
              </Button>
            }
          />
        </div>
      );
    return (
      <div className={styles.list}>
        {list.map((p) => (
          <ScrapRow key={p.id} posting={p} onRemoved={reload} />
        ))}
      </div>
    );
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.left}>
        <h1 className={styles.title}>내 정보</h1>
        <ProfileCard key={profile.id} profile={profile} />
      </div>

      <div className={styles.right}>
        <div className={styles.rightHead}>
          <div>
            <h2 className={styles.title}>
              스크랩한 공고<span className={styles.count}>{data?.length ?? ''}</span>
            </h2>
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
          <label className={pageStyles.sort}>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="정렬">
              <option value="deadline">마감 임박순</option>
              <option value="latest">최신 등록순</option>
            </select>
            <ChevronDownIcon size={10} />
          </label>
        </div>
        {renderList()}
      </div>
    </div>
  );
}
