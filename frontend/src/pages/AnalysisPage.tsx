import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Button, ErrorState, LoadingState, SearchIcon, SparkleIcon } from '../components/common';
import { useToast } from '../components/common/Toast';
import {
  DeadlinePanel,
  FitPanel,
  PostingMainCard,
  StrategyBox,
} from '../components/posting/PostingDetailParts';
import { analyzePosting, type AnalysisInput } from '../api/analysis';
import { getErrorMessage } from '../api/client';
import { useAddToCalendar } from '../hooks/useAddToCalendar';
import { useProfileStore } from '../store/profileStore';
import type { AnalysisResult } from '../types/recommend';
import { computeFit } from '../utils/fit';
import { cx } from '../utils/cx';
import styles from './pages.module.css';

type Mode = AnalysisInput['kind'];
// 디자인에는 "URL 입력" 전환 버튼이 있어서 URL / PDF / 텍스트를 같은 자리에서 바꾸도록 구현
const MODES: { key: Mode; label: string }[] = [
  { key: 'url', label: 'URL 입력' },
  { key: 'pdf', label: 'PDF 업로드' },
  { key: 'text', label: '텍스트 입력' },
];
const MAX_PDF_MB = 10;
const MIN_TEXT_LENGTH = 50;

type Status =
  | { step: 'idle' }
  | { step: 'loading' }
  | { step: 'done'; result: AnalysisResult }
  | { step: 'error'; message: string };

// Figma "5. 공고 분석" (+ 와이어프레임 "분석 중", "분석 실패")
export default function AnalysisPage() {
  const profile = useProfileStore((s) => s.profile);
  const addToCalendar = useAddToCalendar();
  const { toast, showToast } = useToast();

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
      setStatus({ step: 'done', result: await analyzePosting(input) });
    } catch (err) {
      setStatus({ step: 'error', message: getErrorMessage(err) });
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
          <SearchIcon size={18} />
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
          <SearchIcon size={18} />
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
        <SearchIcon size={18} />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="분석할 공고 링크(URL)를 붙여넣어 주세요"
          aria-label="공고 URL"
        />
      </div>
    );
  };

  const renderResult = () => {
    if (status.step === 'loading')
      return <LoadingState message="AI가 공고를 분석하고 있어요. 최대 1분 30초 정도 걸릴 수 있어요." />;
    if (status.step === 'error')
      return (
        <ErrorState
          title="공고를 분석하지 못했어요"
          message={status.message}
          onRetry={() => setStatus({ step: 'idle' })}
        />
      );
    if (status.step !== 'done') return null;

    const { posting, strategy } = status.result;
    return (
      <>
        <PostingMainCard posting={posting} showApplyStart />
        <div className={styles.analysisBottom}>
          <FitPanel fit={profile ? computeFit(posting, profile) : null} horizontal />
          <div className={styles.analysisRight}>
            <DeadlinePanel posting={posting} bar onAddCalendar={async () => showToast(await addToCalendar(posting))} />
            <StrategyBox items={strategy} />
          </div>
        </div>
      </>
    );
  };

  return (
    <div className={styles.container}>
      <section className={styles.analysisHero}>
        <h1 className={styles.analysisTitle}>
          <SparkleIcon size={26} />
          공고 링크 또는 PDF를 업로드해 주세요.
        </h1>
        <p className={styles.analysisDesc}>AI가 지원 자격 · 우대 조건 · 마감일을 한 번에 정리해 줘요!</p>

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

        <form className={styles.analysisForm} onSubmit={onSubmit} noValidate>
          {renderInput()}
          <Button type="submit" variant="navy" className={styles.analyzeBtn} disabled={status.step === 'loading'}>
            분석하기
          </Button>
        </form>
        {fieldError && <p className={styles.fieldError}>{fieldError}</p>}
      </section>

      {renderResult()}
      {toast}
    </div>
  );
}
