import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, CheckIcon, Chip, FieldWrap, Input, SparkleIcon, Tag, TextArea } from '../components/common';
import { BlueHeader } from '../layouts/AppLayout';
import { createProfile, updateProfile } from '../api/profile';
import { getErrorMessage } from '../api/client';
import { useProfileStore } from '../store/profileStore';
import { CATEGORIES, POSTING_TYPES } from '../types/posting';
import { GRADES, MAX_KEYWORDS, type Grade, type ProfileInput } from '../types/profile';
import postingStyles from '../components/posting/posting.module.css';
import styles from './pages.module.css';

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((v) => v !== item) : [...list, item];
}

function FormCard({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className={styles.formCard}>
      <h2 className={styles.formCardHead}>
        <span className={styles.stepBadge}>{step}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** 우측 상단 장식 카드 (디자인 "Recommendation Preview") */
function Preview() {
  return (
    <div className={styles.preview} aria-hidden>
      <div className={`${styles.previewCard} ${styles.previewMain}`}>
        <Tag variant="type">공모전</Tag>
        <p className={styles.previewTitle}>
          2026 SW 아이디어
          <br />
          공모전
        </p>
        <p className={styles.previewMeta}>
          한국정보산업협회 <b>D-12</b>
        </p>
        <span className={`${postingStyles.fit} ${postingStyles.fitOk}`}>
          <CheckIcon size={11} />
          지원 가능
        </span>
      </div>
      <div className={`${styles.previewCard} ${styles.previewSub}`}>
        <p className={styles.previewSubHead}>
          <SparkleIcon size={14} />
          지원 가능 여부
        </p>
        <span className={`${postingStyles.fit} ${postingStyles.fitOk}`}>
          <CheckIcon size={11} />
          지원 가능
        </span>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const saved = useProfileStore((s) => s.profile);
  const setProfile = useProfileStore((s) => s.setProfile);

  const [grade, setGrade] = useState<Grade | null>(saved?.grade ?? null);
  const [major, setMajor] = useState(saved?.major ?? '');
  const [interests, setInterests] = useState(saved?.interests ?? []);
  const [preferredTypes, setPreferredTypes] = useState(saved?.preferredTypes ?? []);
  const [activities, setActivities] = useState(saved?.activities ?? '');
  const [keywords, setKeywords] = useState<string[]>(saved?.interestKeywords ?? []);
  const [keywordDraft, setKeywordDraft] = useState('');
  const isEdit = Boolean(saved?.id);

  /** 세부 관심 키워드: Enter 또는 쉼표로 추가, 최대 5개 */
  const addKeyword = () => {
    const k = keywordDraft.trim().replace(/,$/, '');
    if (!k || keywords.includes(k) || keywords.length >= MAX_KEYWORDS) return setKeywordDraft('');
    setKeywords([...keywords, k]);
    setKeywordDraft('');
  };
  const onKeywordKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return; // 한글 조합 중 Enter 무시
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addKeyword();
    }
  };
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 와이어프레임: 필수 정보(학년·전공·관심 분야)를 입력하지 않으면 버튼 비활성화
  const canSubmit = grade !== null && major.trim().length > 0 && interests.length > 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit || grade === null) return;

    const input: ProfileInput = {
      grade,
      major: major.trim(),
      interests,
      interestKeywords: keywords,
      preferredTypes,
      activities: activities.trim() || null,
    };

    setSubmitting(true);
    setSubmitError('');
    try {
      // 최초 등록은 POST, 이미 UUID 가 있으면 PUT 으로 수정
      const result = saved?.id ? await updateProfile(saved.id, input) : await createProfile(input);
      setProfile(result);
      navigate('/', { replace: true });
    } catch (err) {
      setSubmitError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.onboarding}>
      <BlueHeader />
      <div className={styles.onboardingInner}>
        <div className={styles.hero}>
          <div>
            <p className={styles.heroBig}>10초면 끝!</p>
            <h1 className={styles.heroSub}>나만의 공고 추천 받기</h1>
            <p className={styles.heroDesc}>학년·전공·관심 분야만 입력하면 바로 시작할 수 있어요</p>
          </div>
          <Preview />
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.formCards}>
            <FormCard step={1} title="학년 · 전공">
              <FieldWrap label="학년" required>
                <div className={styles.chips} role="group" aria-label="학년">
                  {GRADES.map((g) => (
                    <Chip key={g} selected={grade === g} onClick={() => setGrade(g)}>
                      {g}학년
                    </Chip>
                  ))}
                </div>
              </FieldWrap>
              <Input
                label="전공"
                required
                placeholder="예: 컴퓨터공학"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
              />
            </FormCard>

            <FormCard step={2} title="관심 분야">
              <FieldWrap label="관심 분야" required labelNote="(복수선택)">
                <div className={styles.chips} role="group" aria-label="관심 분야">
                  {CATEGORIES.map((c) => (
                    <Chip key={c} selected={interests.includes(c)} onClick={() => setInterests(toggle(interests, c))}>
                      {c}
                    </Chip>
                  ))}
                </div>
              </FieldWrap>
              <Input
                label="세부 관심 키워드"
                labelNote={`(선택, 최대 ${MAX_KEYWORDS}개 · Enter로 추가)`}
                placeholder={keywords.length >= MAX_KEYWORDS ? '키워드는 5개까지 입력할 수 있어요' : '예: 백엔드, 브랜딩'}
                value={keywordDraft}
                disabled={keywords.length >= MAX_KEYWORDS}
                onChange={(e) => setKeywordDraft(e.target.value)}
                onKeyDown={onKeywordKeyDown}
                onBlur={addKeyword}
              />
              {keywords.length > 0 && (
                <div className={styles.chips} role="group" aria-label="세부 관심 키워드">
                  {keywords.map((k) => (
                    <Chip key={k} selected onClick={() => setKeywords(keywords.filter((v) => v !== k))}>
                      #{k} ✕
                    </Chip>
                  ))}
                </div>
              )}
            </FormCard>

            <FormCard step={3} title="희망 조건 / 이력">
              <FieldWrap label="희망 공고 유형" labelNote="(선택)">
                <div className={styles.chips} role="group" aria-label="희망 공고 유형">
                  {POSTING_TYPES.map((t) => (
                    <Chip
                      key={t}
                      selected={preferredTypes.includes(t)}
                      onClick={() => setPreferredTypes(toggle(preferredTypes, t))}
                    >
                      {t}
                    </Chip>
                  ))}
                </div>
              </FieldWrap>
              <TextArea
                label="수상/활동 이력"
                labelNote="(선택)"
                placeholder="예: 교내 해커톤 참가, 프로젝트 2개"
                value={activities}
                onChange={(e) => setActivities(e.target.value)}
              />
            </FormCard>
          </div>

          {submitError && <p className={styles.formError}>{submitError}</p>}
          <div className={styles.submitWrap}>
            <Button type="submit" size="lg" className={styles.submitBtn} disabled={!canSubmit || submitting}>
              {submitting ? '저장 중...' : isEdit ? '내 정보 저장하기' : '맞춤 공고 추천 받기'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
