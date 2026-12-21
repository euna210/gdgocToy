import { Fragment, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Button, IllustState, SearchIcon } from '../components/common';
import { FitPanel, PostingResultCard, StrategyPanel } from '../components/posting/PostingDetailParts';
import { ProfileSummary } from './PostingListPage';
import { analyzePosting, type AnalysisInput } from '../api/analysis';
import { ApiError, getErrorMessage } from '../api/client';
import { useProfileStore } from '../store/profileStore';
import type { AnalysisResult } from '../types/recommend';
import { cx } from '../utils/cx';
import { saveStrategy } from '../utils/strategy';
import floatingChips from '../assets/figma/floating-chips.svg';
import postingStyles from '../components/posting/posting.module.css';
import styles from './pages.module.css';

type Mode = AnalysisInput['kind'];
// Figma 는 URL 입력 / PDF 업로드 두 개. 테스트·시연용으로 텍스트 입력도 함께 둠
const MODES: { key: Mode; label: string }[] = [
  { key: 'url', label: 'URL 입력' },
  { key: 'pdf', label: 'PDF 업로드' },
  { key: 'text', label: '텍스트 입력' },
];
const MAX_PDF_MB = 10;
const MIN_TEXT_LENGTH = 50;
const STEPS = ['링크 · PDF 올리기', 'AI 분석', '지원 가능 여부 확인'];

type Status =
  | { step: 'idle' }
  | { step: 'loading' }
  | { step: 'done'; result: AnalysisResult }
  | { step: 'error'; status: number | null; message: string };

// Figma "5. 공고 분석" (+ 분석 전 / 분석 중 / 분석 실패)
export default function AnalysisPage() {
  const profile = useProfileStore((s) => s.profile);

  const [mode, setMode] = useState<Mode>('url');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [status, setStatus] = useState<Status>({ step: 'idle' });
  const fileRef = useRef<HTMLInputElement>(null);

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    if (f.type !== 'application/pdf') return setFieldError('PDF 파일만 올릴 수 있어요.');
    if (f.size > MAX_PDF_MB * 1024 * 1024) return setFieldError(`${MAX_PDF_MB}MB 이하 파일만 올릴 수 있어요.`);
    setFieldError('');
    setFile(f);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files[0]);
  };

  /** 입력 검증 후 요청 데이터 만들기 */
  const buildInput = (): AnalysisInput | null => {
    const fail = (message: string) => {
      setFieldError(message);
      return null;
    };
    if (mode === 'pdf') return file ? { kind: 'pdf', file } : fail('PDF 파일을 선택해 주세요.');
    if (mode === 'url') {
      try {
        const u = new URL(url.trim());
        if (!/^https?:$/.test(u.protocol)) throw new Error();
      } catch {
        return fail('http:// 또는 https:// 로 시작하는 주소를 입력해 주세요.');
      }
      return { kind: 'url', url: url.trim() };
    }
    if (text.trim().length < MIN_TEXT_LENGTH) return fail(`공고 내용을 ${MIN_TEXT_LENGTH}자 이상 붙여넣어 주세요.`);
    return { kind: 'text', text: text.trim() };
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const input = buildInput();
    if (!input) return;
    setFieldError('');
    setStatus({ step: 'loading' });
    try {
      const result = await analyzePosting(input);
      saveStrategy(result.posting.id, result.strategy);
      setStatus({ step: 'done', result });
    } catch (err) {
      setStatus({
        step: 'error',
        status: err instanceof ApiError ? err.status : null,
        message: getErrorMessage(err),
      });
    }
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setFieldError('');
  };

  const renderInput = () => {
    if (mode === 'pdf')
      return (
        <div
          className={cx(styles.analysisInput, dragging && styles.dragOver)}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <SearchIcon size={19} />
          <button type="button" className={styles.fileBtn} onClick={() => fileRef.current?.click()}>
            {file ? <strong>{file.name}</strong> : `PDF를 끌어다 놓거나 클릭해서 선택하세요 (최대 ${MAX_PDF_MB}MB)`}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            hidden
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
        </div>
      );
    if (mode === 'text')
      return (
        <div className={cx(styles.analysisInput, styles.textMode)}>
          <SearchIcon size={19} />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="공고 본문을 복사해서 붙여넣어 주세요"
            aria-label="공고 내용"
          />
        </div>
      );
    return (
      <div className={styles.analysisInput}>
        <SearchIcon size={19} />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="분석할 공고 링크(URL)를 붙여넣어 주세요"
          aria-label="공고 URL"
        />
      </div>
    );
  };

  const renderBody = () => {
    if (status.step === 'done') {
      const { posting, strategy } = status.result;
      return (
        <div className={postingStyles.resultLayout}>
          <PostingResultCard posting={posting} profile={profile} />
          <div className={postingStyles.rail}>
            <FitPanel posting={posting} profile={profile} />
            <StrategyPanel posting={posting} strategy={strategy} />
          </div>
        </div>
      );
    }

    let content;
    if (status.step === 'loading')
      content = (
        <IllustState
          name="loading"
          title="AI가 공고를 읽는 중이에요..."
          description={'지원 자격과 마감일을 정리하고 있어요.\n잠시만 기다려 주세요.'}
        >
          <div className={styles.progress} role="progressbar" aria-label="분석 중">
            <span />
          </div>
        </IllustState>
      );
    else if (status.step === 'error')
      content = (
        <IllustState
          name="error"
          title={status.status === 422 ? '본문을 읽을 수 없습니다.' : '공고를 분석하지 못했어요'}
          description={
            status.status === 422 ? '링크가 올바른지 확인하거나\nPDF 파일로 다시 올려 주세요.' : status.message
          }
          action={
            <Button variant="dark" className={styles.retryBtn} onClick={() => setStatus({ step: 'idle' })}>
              다시 시도
            </Button>
          }
        />
      );
    else
      content = (
        <IllustState
          name="before"
          title="분석할 공고를 올려 주세요"
          description={'공고 링크를 붙여넣거나 PDF를 올리면\n지원 자격 · 우대 조건 · 마감일을 정리해 드려요.'}
        >
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <Fragment key={s}>
                {i > 0 && <span className={styles.stepArrow}>›</span>}
                <li className={styles.step}>
                  <b>{i + 1}</b>
                  {s}
                </li>
              </Fragment>
            ))}
          </ol>
        </IllustState>
      );

    return <section className={cx(postingStyles.panel, styles.statePanel)}>{content}</section>;
  };

  return (
    <div className={styles.wideContainer}>
      <div className={styles.analysisTop}>
        <section className={styles.analysisBanner}>
          <h1 className={styles.bannerTitle}>공고 링크 / PDF를 업로드해 주세요.</h1>
          <p className={styles.bannerDesc}>AI가 지원 적합한 공고인지 확인해줄거예요!</p>
          <img className={styles.floatingChips} src={floatingChips} alt="" />

          <form className={styles.uploadBox} onSubmit={onSubmit} noValidate>
            <div className={styles.modeSwitch} role="tablist" aria-label="입력 방식">
              {MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  role="tab"
                  aria-selected={mode === m.key}
                  className={cx(styles.modeBtn, mode === m.key && styles.modeActive)}
                  onClick={() => switchMode(m.key)}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className={styles.analysisForm}>
              {renderInput()}
              <Button type="submit" variant="navy" className={styles.analyzeBtn} disabled={status.step === 'loading'}>
                분석하기
              </Button>
            </div>
            {fieldError && <p className={styles.fieldError}>{fieldError}</p>}
          </form>
        </section>
        <ProfileSummary />
      </div>

      {renderBody()}
    </div>
  );
}
