import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Chip, FieldWrap, ILLUSTS, Input, TextArea } from '../components/common';
import { BlueHeader } from '../layouts/AppLayout';
import { createProfile, updateProfile } from '../api/profile';
import { getErrorMessage } from '../api/client';
import { useProfileStore } from '../store/profileStore';
import { CATEGORIES, POSTING_TYPES } from '../types/posting';
import { GRADES, MAX_KEYWORDS, type Grade, type ProfileInput } from '../types/profile';
import { parseKeywords, toggle } from '../utils/profile';
import stepBadge from '../assets/figma/step-badge.svg';
import styles from './pages.module.css';

function FormCard({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className={styles.formCard}>
      <h2 className={styles.formCardHead}>
        <span className={styles.stepBadge}>
          <img src={stepBadge} alt="" />
          <span>{step}</span>
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

// Figma "1. 정보 입력"
export default function OnboardingPage() {
  const navigate = useNavigate();
  const saved = useProfileStore((s) => s.profile);
  const setProfile = useProfileStore((s) => s.setProfile);

  const [grade, setGrade] = useState<Grade | null>(saved?.grade ?? null);
  const [major, setMajor] = useState(saved?.major ?? '');
  const [interests, setInterests] = useState(saved?.interests ?? []);
  const [keywords, setKeywords] = useState((saved?.interestKeywords ?? []).join(', '));
  const [preferredTypes, setPreferredTypes] = useState(saved?.preferredTypes ?? []);
  const [activities, setActivities] = useState(saved?.activities ?? '');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 필수 정보(학년·전공·관심 분야)를 입력하지 않으면 버튼 비활성화
  const canSubmit = grade !== null && major.trim().length > 0 && interests.length > 0;
  const keywordCount = parseKeywords(keywords).length;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit || grade === null) return;

    const input: ProfileInput = {
      grade,
      major: major.trim(),
      interests,
      interestKeywords: parseKeywords(keywords),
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
          <div className={styles.heroText}>
            <div>
              <p className={styles.heroBig}>10초면 끝!</p>
              <h1 className={styles.heroSub}>나만의 공고 추천 받기</h1>
            </div>
            <p className={styles.heroDesc}>학년·전공·관심 분야만 입력하면 바로 시작할 수 있어요</p>
          </div>
          <img className={styles.heroIllustSub} src={ILLUSTS.noScrap} alt="" />
          <img className={styles.heroIllustMain} src={ILLUSTS.before} alt="" />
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
              <TextArea
                label="세부 관심 키워드"
                labelNote="(선택)"
                placeholder={`관심 있는 분야 및 직무를 단어로 입력해 주세요.\n(최대 ${MAX_KEYWORDS}개)`}
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                hint={keywordCount ? `${keywordCount} / ${MAX_KEYWORDS}개 · 쉼표로 구분해요` : '쉼표로 구분해서 입력해요'}
              />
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
              {submitting ? '저장 중...' : '맞춤 공고 추천 받기'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
