import before from '../../assets/figma/illust-before-analysis.svg';
import loading from '../../assets/figma/illust-loading.svg';
import error from '../../assets/figma/illust-error.svg';
import empty from '../../assets/figma/illust-empty.svg';
import noScrap from '../../assets/figma/illust-no-scrap.svg';
import upload from '../../assets/figma/illust-upload.svg';
import calendar from '../../assets/figma/illust-calendar.svg';

// Figma 컴포넌트 "Illust/*" (240 x 200)
export const ILLUSTS = { before, loading, error, empty, noScrap, upload, calendar };
export type IllustName = keyof typeof ILLUSTS;
