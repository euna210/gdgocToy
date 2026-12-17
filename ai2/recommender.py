import argparse
import hashlib
import json
import os
import re
import sys
import time
from collections import Counter, OrderedDict
from datetime import date, datetime

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(HERE, "data")
SCHEMA_DIR = os.path.join(HERE, "schemas")

DEFAULT_CONFIG = {
    "weights": {
        "interest_similarity": 0.45,
        "tag_match": 0.15,
        "qualification_match": 0.1,
        "major_fit": 0.1,
        "type_preference": 0.1,
        "preference_match": 0.05,
        "deadline_urgency": 0.05,
    },
    "backend_weights": {
        "st": {
            "interest_similarity": 0.45,
            "tag_match": 0.35,
            "qualification_match": 0.05,
            "major_fit": 0.05,
            "type_preference": 0.05,
            "preference_match": 0.025,
            "deadline_urgency": 0.025,
        },
    },

    "history": {
        "blend": 0.35,
        "saved": 1.0,
        "clicked": 0.5,
        "hidden_penalty": 0.15,
        "max_items": 20,
    },
    "mmr_lambda": 0.6,
    "mmr_min_sim": {"st": 0.85, "tfidf": 0.6},
    "qual_floor": 0.5,
    "min_interest": {"st": None, "tfidf": 0.03},
    "user_text": "interests",
    "rerank_k": 10,
    "drop_low_fit": True,
    "expand_categories": True,
}

CATEGORY_KEYWORDS = {
    "IT/개발": ["IT", "개발", "소프트웨어", "프로그래밍", "코딩", "AI", "인공지능", "데이터", "머신러닝", "딥러닝",
              "앱", "웹", "서버", "백엔드", "프론트엔드", "클라우드", "보안", "알고리즘", "해커톤", "챗봇"],
    "디자인": ["디자인", "UI", "UX", "브랜딩", "시각", "그래픽", "포스터", "일러스트", "프로토타입", "제품디자인"],
    "마케팅": ["마케팅", "홍보", "광고", "브랜드", "SNS", "콘텐츠", "PR", "캠페인", "서포터즈"],
    "경영/창업": ["경영", "창업", "스타트업", "사업", "비즈니스", "사업계획", "기획", "피칭", "투자", "금융"],
    "공학": ["공학", "기계", "전기", "전자", "로봇", "임베디드", "화학", "건축", "설계", "제조"],
    "인문/사회": ["인문", "사회", "정책", "문학", "역사", "철학", "교육", "봉사", "공공", "글쓰기"],
    "예술/콘텐츠": ["예술", "콘텐츠", "영상", "사진", "음악", "미술", "웹툰", "공연", "창작", "미디어"],
    "기타": [],
}

TUNED_CONFIG_PATH = os.path.join(HERE, "tuned_config.json")


def _num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def _clean_weights(raw):
    if not isinstance(raw, dict):
        return None
    weights = {k: float(v) for k, v in raw.items() if k in SCORE_COMPONENTS and _num(v) and v >= 0}
    total = sum(weights.values())
    return {k: round(v / total, 4) for k, v in weights.items()} if total > 0 else None


def _apply_tuned(cfg, path=TUNED_CONFIG_PATH):
    if not os.path.exists(path):
        return
    try:
        with open(path, encoding="utf-8") as f:
            tuned = json.load(f)
        for backend, value in (tuned.get("min_interest") or {}).items():
            if backend in cfg["min_interest"] and (value is None or _num(value)):
                cfg["min_interest"][backend] = value
        weights = _clean_weights(tuned.get("weights"))
        if weights:
            cfg["weights"] = weights
        for backend, value in (tuned.get("backend_weights") or {}).items():
            if backend in cfg["min_interest"] and _clean_weights(value):
                cfg["backend_weights"][backend] = _clean_weights(value)
        for k, v in (tuned.get("history") or {}).items():
            if k in cfg["history"] and _num(v) and v >= 0:
                cfg["history"][k] = int(v) if k == "max_items" else float(v)
        if _num(tuned.get("mmr_lambda")) and 0 <= tuned["mmr_lambda"] <= 1:
            cfg["mmr_lambda"] = float(tuned["mmr_lambda"])
        for backend, value in (tuned.get("mmr_min_sim") or {}).items():
            if backend in cfg["mmr_min_sim"] and _num(value) and 0 <= value <= 1:
                cfg["mmr_min_sim"][backend] = float(value)
    except Exception as e:
        print(f"[recommender] tuned_config.json 무시: {type(e).__name__}: {e}", file=sys.stderr)

SCORE_COMPONENTS = {
    "interest_similarity": "의미 유사도(관심 분야 ↔ 공고 제목·요약·태그 임베딩, 저장·클릭 이력 반영)",
    "tag_match": "관심 분야와 공고 태그가 글자로 겹치는 정도(Dice 계수)",
    "qualification_match": "우대 조건 충족(기술·수상·경험)",
    "major_fit": "전공 적합(지원 가능 전공에 있음 1.0, 공고 글에 전공이 나옴 0.8, 언급 없음 0.5)",
    "type_preference": "희망 유형 순서(첫 번째 희망 유형 1.0 ~ 마지막 0.5)",
    "preference_match": "팀/개인, 온·오프라인 선호 일치",
    "deadline_urgency": "마감 임박도(D-3 이내 1.0 → D-30 이상 0, 상시·미정 0.3)",
}


_apply_tuned(DEFAULT_CONFIG)

BASELINE_CONFIG = dict(
    DEFAULT_CONFIG,
    weights={"interest_similarity": 0.6, "qualification_match": 0.3, "preference_match": 0.1},
    qual_floor=0.0,
    min_interest={"st": None, "tfidf": None},
    user_text="interests",
    drop_low_fit=False,
    mmr_lambda=1.0,
    backend_weights={},
    expand_categories=False,
)

WEEK5_CONFIG = dict(
    DEFAULT_CONFIG,
    weights={"interest_similarity": 0.75, "qualification_match": 0.15, "preference_match": 0.1},
    mmr_lambda=1.0,
    backend_weights={},
    expand_categories=False,
)

WEIGHTS = DEFAULT_CONFIG["weights"]
STAGE2_TOP_K = 20
RERANK_K = DEFAULT_CONFIG["rerank_k"]
DEADLINE_MENTION_DAYS = 14
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"
GEMINI_RETRIES = 3
GEMINI_TIMEOUT_MS = 15_000
GEMINI_BUDGET_S = 25
GEMINI_NO_RETRY_CODES = (400, 401, 403, 404, 429)
ST_MODEL = "paraphrase-multilingual-MiniLM-L12-v2"

FIT_LEVELS = ("높음", "보통", "낮음")
_FIT_ALIASES = {"high": "높음", "medium": "보통", "mid": "보통", "low": "낮음"}

LLM_SYSTEM = """너는 대학생에게 공모전·인턴십·장학금·대외활동을 추천하는 도우미다. 주어진 후보 안에서만 순위를 정한다.

[평가 기준] 위에 있을수록 중요하다.
1. 관심 분야 일치: 사용자 interests와 공고 title·summary·tags가 실제로 같은 분야인가.
2. 전공·기술 적합: major·skills가 공고 내용이나 우대 조건(preferred)과 맞는가.
3. 우대 조건·이력: skills·awards·experiences 중 preferred와 맞는 것이 있는가. 우대 조건만 맞고 관심 분야가 다르면 높게 두지 않는다.
4. 선호: preferred_types 앞쪽 유형, team_preference·mode_preference를 조금 더 높게 본다. liked_titles(사용자가 저장·클릭한 공고)와 비슷한 공고는 높이고, hidden_titles(숨긴 공고)와 비슷한 공고는 낮춘다.
5. 점수가 비슷하면 서로 다른 분야·유형의 공고가 위쪽에 고르게 오게 한다.
score는 규칙 기반 사전 점수다. 참고만 하고, 틀렸다고 판단하면 순서를 바꿔도 된다.

[fit] 관심 분야와 직접 맞으면 "높음", 일부만 겹치면 "보통", 거의 관련 없으면 "낮음". 억지로 높게 주지 않는다.

[reason] 1~2문장, 합쳐서 100자 이내. 사용자의 관심사·전공·기술·경험 중 무엇이 공고의 어떤 내용과 맞는지 쓴다.

[금지]
- 입력 JSON에 없는 내용(상금 액수, 경쟁률, 기관 평판, 일정, 합격 가능성, 채용 연계 등)을 쓰지 않는다.
- 사용자 프로필에 없는 경험·기술·수상을 있다고 쓰지 않는다.
- 마감일, D-day, 상시 모집 여부는 쓰지 않는다(시스템이 따로 붙인다).
- reason에 저장·클릭·숨김 이력(liked_titles, hidden_titles)을 쓰지 않는다. 이력은 순서를 정할 때만 참고한다.
- 후보에 없는 post_id를 만들지 않는다. 모든 후보를 한 번씩만 넣는다.

[출력] JSON 배열만 출력한다. 배열 순서가 최종 순위다."""

RERANK_SCHEMA = {
    "type": "array",
    "items": {
        "type": "object",
        "properties": {
            "post_id": {"type": "string"},
            "fit": {"type": "string", "enum": list(FIT_LEVELS)},
            "reason": {"type": "string"},
        },
        "required": ["post_id", "fit", "reason"],
    },
}
REASON_MAX_SENTENCES = 2
REASON_MAX_CHARS = 120


class TTLCache:

    def __init__(self, maxsize=500, ttl=6 * 3600, now=time.monotonic):
        self.maxsize, self.ttl, self.now = maxsize, ttl, now
        self._data = OrderedDict()
        self.hits = self.misses = 0

    def __contains__(self, key):
        item = self._data.get(key)
        if item is None or self.now() - item[0] > self.ttl:
            self._data.pop(key, None)
            self.misses += 1
            return False
        return True

    def __getitem__(self, key):
        stamp, value = self._data[key]
        self._data.move_to_end(key)
        self.hits += 1
        return value

    def __setitem__(self, key, value):
        self._data[key] = (self.now(), value)
        self._data.move_to_end(key)
        while len(self._data) > self.maxsize:
            self._data.popitem(last=False)

    def __len__(self):
        return len(self._data)

    def stats(self):
        return {"size": len(self._data), "maxsize": self.maxsize, "hits": self.hits, "misses": self.misses}


class LLMUnavailable(RuntimeError):
    pass


class LLMGuard:

    def __init__(self, fn, cooldown=60, now=time.monotonic):
        self.fn, self.cooldown, self.now = fn, cooldown, now
        self.open_until = 0.0
        self.calls = self.failures = self.skipped = 0
        self.last_error = None

    def __call__(self, prompt, **kw):
        if self.now() < self.open_until:
            self.skipped += 1
            raise LLMUnavailable(f"최근 LLM 호출이 실패해 {self.open_until - self.now():.0f}초 동안 건너뜁니다")
        self.calls += 1
        try:
            return self.fn(prompt, **kw)
        except Exception as e:
            self.failures += 1
            self.last_error = error_code(e)
            self.open_until = self.now() + self.cooldown
            raise

    def stats(self):
        return {"calls": self.calls, "failures": self.failures, "skipped": self.skipped,
                "last_error": self.last_error, "cooling_down": self.now() < self.open_until}


def error_code(e):
    text = f"{type(e).__name__}: {e}".lower()
    if isinstance(e, LLMUnavailable):
        return "llm_skipped"
    if "api_key" in text or "api key" in text:
        return "no_key"
    if getattr(e, "code", None) == 429 or "429" in text or "quota" in text or "resource_exhausted" in text:
        return "quota"
    if isinstance(e, ValueError):
        return "bad_response"
    if "timeout" in text or "timed out" in text or isinstance(e, TimeoutError):
        return "timeout"
    return "unavailable"


def error_text(e, limit=200):
    msg = f"{type(e).__name__}: {e}"
    for k in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        v = os.environ.get(k)
        if v and len(v) >= 8:
            msg = msg.replace(v, "***")
    return msg[:limit]


def make_config(overrides=None):
    cfg = {k: (dict(v) if isinstance(v, dict) else v) for k, v in DEFAULT_CONFIG.items()}
    for k, v in (overrides or {}).items():
        if k not in cfg:
            raise KeyError(f"알 수 없는 설정: {k}")
        cfg[k] = dict(v) if isinstance(v, dict) else v
    if "weights" in (overrides or {}) and "backend_weights" not in overrides:
        cfg["backend_weights"] = {}
    return cfg


def weights_for(cfg, backend):
    return (cfg.get("backend_weights") or {}).get(backend) or cfg["weights"]


class TfidfEmbedder:

    name = "tfidf"

    def fit_transform(self, texts):
        grams = [self._grams(t) for t in texts]
        vocab = {g: i for i, g in enumerate(sorted({g for gs in grams for g in gs}))}
        df = np.zeros(len(vocab))
        for gs in grams:
            for g in set(gs):
                df[vocab[g]] += 1
        idf = np.log((1 + len(texts)) / (1 + df)) + 1
        mat = np.zeros((len(texts), len(vocab)))
        for r, gs in enumerate(grams):
            for g in gs:
                mat[r, vocab[g]] += 1
        mat *= idf
        return _normalize(mat)

    def similarities(self, texts):
        from collections import Counter
        import math

        counts = [Counter(self._grams(t)) for t in texts]
        df = Counter(g for c in counts for g in c)
        n = len(texts)
        idf = {g: math.log((1 + n) / (1 + v)) + 1 for g, v in df.items()}

        def weigh(c):
            w = {g: k * idf[g] for g, k in c.items()}
            norm = math.sqrt(sum(v * v for v in w.values())) or 1.0
            return w, norm

        qw, qn = weigh(counts[0])
        sims = np.zeros(n - 1)
        for i, c in enumerate(counts[1:]):
            dw, dn = weigh(c)
            small, big = (qw, dw) if len(qw) < len(dw) else (dw, qw)
            sims[i] = sum(v * big.get(g, 0.0) for g, v in small.items()) / (qn * dn)
        return sims

    @staticmethod
    def _grams(text):
        text = re.sub(r"\s+", "", text.lower())
        return [text[i:i + n] for n in (2, 3) for i in range(len(text) - n + 1)]


def st_model_cached(model=ST_MODEL):
    name = model if "/" in model else f"sentence-transformers/{model}"
    home = os.environ.get("HF_HOME") or os.path.join(os.path.expanduser("~"), ".cache", "huggingface")
    hub = os.environ.get("HF_HUB_CACHE") or os.path.join(home, "hub")
    snapshots = os.path.join(hub, "models--" + name.replace("/", "--"), "snapshots")
    return os.path.isdir(snapshots) and bool(os.listdir(snapshots))


def _set_hf_offline(on):
    os.environ["HF_HUB_OFFLINE"] = "1" if on else "0"
    hub = sys.modules.get("huggingface_hub")
    if hub is not None and hasattr(hub, "constants"):
        hub.constants.HF_HUB_OFFLINE = on


def load_st_model(model=ST_MODEL):
    forced = "HF_HUB_OFFLINE" not in os.environ and st_model_cached(model)
    if forced:
        _set_hf_offline(True)
    from sentence_transformers import SentenceTransformer

    try:
        return SentenceTransformer(model, local_files_only=True)
    except Exception:
        if forced:
            _set_hf_offline(False)
        return SentenceTransformer(model)


class SentenceTransformerEmbedder:

    name = "st"

    def __init__(self, model=ST_MODEL, cache_path=None, encoder=None):
        if encoder is None:
            encoder = load_st_model(model)
        self.model_name = model
        self.model = encoder
        self.cache_path = cache_path or os.path.join(
            os.path.dirname(os.path.abspath(__file__)), f".embedding_cache_{model.replace('/', '_')}.npz")
        self.cache = self._load()

    def fit_transform(self, texts):
        keys = [self._key(t) for t in texts]
        missing = {k: t for k, t in zip(keys, texts) if k not in self.cache}
        if missing:
            vecs = np.asarray(self.model.encode(list(missing.values())))
            self.cache.update(zip(missing.keys(), vecs))
            self._save()
        return _normalize(np.stack([self.cache[k] for k in keys]))

    def _key(self, text):
        return hashlib.sha1(f"{self.model_name}|{text}".encode("utf-8")).hexdigest()

    def _load(self):
        if not os.path.exists(self.cache_path):
            return {}
        try:
            with np.load(self.cache_path) as data:
                return {k: data[k] for k in data.files}
        except Exception:
            return {}

    def _save(self):
        tmp = self.cache_path + ".tmp.npz"
        np.savez(tmp, **self.cache)
        os.replace(tmp, self.cache_path)


_EMBEDDERS = {}


def get_embedder(backend):
    if backend == "tfidf":
        return TfidfEmbedder()
    if backend == "st":
        if "st" not in _EMBEDDERS:
            _EMBEDDERS["st"] = SentenceTransformerEmbedder()
        return _EMBEDDERS["st"]
    raise ValueError(f"알 수 없는 backend: {backend}")


def _normalize(mat):
    norm = np.linalg.norm(mat, axis=1, keepdims=True)
    norm[norm == 0] = 1
    return mat / norm


def pid(post):
    return post.get("post_id") or post.get("id") or post["link"]


def hard_filter(user, post, today):
    if post.get("deadline") and datetime.strptime(post["deadline"], "%Y-%m-%d").date() < today:
        return "마감 지남"
    if post["type"] not in user["preferred_types"]:
        return "희망 유형 아님"
    if post.get("min_grade") and user["grade"] < post["min_grade"]:
        return "학년 자격 불충족"
    if post.get("max_grade") and user["grade"] > post["max_grade"]:
        return "학년 자격 불충족"
    majors = post.get("allowed_majors") or []
    if majors and not any(_same(user["major"], m) for m in majors):
        return "전공 자격 불충족"
    return None


def _same(a, b):
    return a.strip().lower() == b.strip().lower()


def posting_text(post):
    return " ".join([post["title"], post.get("summary") or "", " ".join(post.get("tags", []))])


def user_text(user, mode="interests", expand=False):
    parts = list(user["interests"])
    if expand:
        for interest in user["interests"]:
            parts += CATEGORY_KEYWORDS.get(str(interest).strip(), [])
    if mode in ("interests_major", "interests_major_skills"):
        parts.append(user.get("major") or "")
    if mode == "interests_major_skills":
        parts += user.get("skills", [])
    elif mode != "interests" and mode != "interests_major":
        raise ValueError(f"알 수 없는 user_text: {mode}")
    return " ".join(p.strip() for p in parts if p and p.strip())


def history_match(user, post, floor=DEFAULT_CONFIG["qual_floor"]):
    conds = post.get("preferred", [])
    if not conds:
        return 0.5, []
    have = [h.lower() for h in user.get("skills", []) + user.get("awards", []) + user.get("experiences", [])]
    matched = [c for c in conds if any(_hit(c, h) for h in have)]
    return floor + (1 - floor) * len(matched) / len(conds), matched


def _hit(cond, have):
    cond = cond.lower()
    if have in cond or cond in have:
        return True
    return any(len(tok) >= 3 and tok in cond for tok in re.split(r"\s+", have))


def preference_match(user, post):
    text = posting_text(post) + " " + " ".join(post.get("preferred", []))
    scores = []
    team = user.get("team_preference", "무관")
    if team != "무관":
        part = post.get("participation")
        if part is None and ("팀" in text or "개인" in text):
            part = "팀" if "팀" in text else "개인"
        scores.append(0.5 if part is None else 1.0 if part in ("둘다", "무관", team) else 0.0)
    mode = user.get("mode_preference", "무관")
    if mode != "무관":
        m = post.get("mode")
        if m is None and ("온라인" in text or "오프라인" in text):
            m = "온라인" if "온라인" in text else "오프라인"
        scores.append(0.5 if m is None else 1.0 if m in ("무관", "혼합", mode) else 0.0)
    return float(np.mean(scores)) if scores else 0.5


def tag_match(user, post):
    interests = [i.strip().lower() for i in user.get("interests", []) if i and i.strip()]
    tags = [t.strip().lower() for t in post.get("tags", []) if t and t.strip()]
    if not interests or not tags:
        return 0.0
    hit_i = sum(any(i in t or t in i for t in tags) for i in interests)
    hit_t = sum(any(i in t or t in i for i in interests) for t in tags)
    return (hit_i + hit_t) / (len(interests) + len(tags))


def major_fit(user, post):
    major = (user.get("major") or "").strip().lower()
    if not major:
        return 0.5
    if any(_same(major, m) for m in post.get("allowed_majors") or []):
        return 1.0
    text = " ".join([post.get("title") or "", post.get("summary") or "", " ".join(post.get("tags", [])),
                     " ".join(post.get("eligibility_text", []))]).lower()
    return 0.8 if re.search(rf"(?<![a-z0-9]){re.escape(major)}(?![a-z0-9])", text) else 0.5


def type_preference(user, post):
    types_ = user.get("preferred_types") or []
    if post["type"] not in types_ or len(types_) == 1:
        return 1.0 if post["type"] in types_ else 0.0
    return 1.0 - 0.5 * types_.index(post["type"]) / (len(types_) - 1)


URGENT_DAYS, FAR_DAYS, OPEN_URGENCY = 3, 30, 0.3


def deadline_urgency(post, today):
    dd = d_day(post, today)
    if dd is None:
        return OPEN_URGENCY
    if dd <= URGENT_DAYS:
        return 1.0
    return max(0.0, (FAR_DAYS - dd) / (FAR_DAYS - URGENT_DAYS))


def current_date():
    value = os.environ.get("RECOMMENDER_TODAY")
    if value:
        try:
            return datetime.strptime(value, "%Y-%m-%d").date()
        except ValueError:
            print(f"[recommender] RECOMMENDER_TODAY 형식 오류(무시): {value}", file=sys.stderr)
    return date.today()


def d_day(post, today):
    if not post.get("deadline"):
        return None
    return (datetime.strptime(post["deadline"], "%Y-%m-%d").date() - today).days


def deadline_suffix(post, today):
    dd = d_day(post, today)
    if dd is not None:
        if dd == 0:
            return " (오늘 마감)"
        return f" (마감 D-{dd})" if dd <= DEADLINE_MENTION_DAYS else ""
    return " (상시 모집)" if post.get("deadline_type") == "상시" else ""


def build_reason(user, post, detail, matched, today):
    parts = []
    overlap = [i for i in user["interests"] if any(i in t or t in i for t in post.get("tags", []))]
    if overlap:
        parts.append(f"{', '.join(overlap)} 관심사와 공고 분야가 일치")
    elif detail["interest_similarity"] >= 0.5:
        parts.append("관심 분야와 공고 내용이 유사")
    if post.get("min_grade"):
        parts.append(f"{user['grade']}학년 지원 가능")
    if matched:
        parts.append(f"우대 조건({', '.join(matched)}) 충족")
    body = (", ".join(parts) + "합니다.") if parts else "관심 분야와 일부 관련된 공고입니다."
    return body + deadline_suffix(post, today)


def _compact(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def build_prompt(user, items, today, extra=None):
    cands = []
    for it in items:
        p = it["_post"]
        cand = {
            "post_id": pid(p),
            "title": p["title"],
            "type": p["type"],
            "summary": p.get("summary") or "",
            "tags": p.get("tags", []),
            "eligibility_text": p.get("eligibility_text", []),
            "preferred": p.get("preferred", []),
            "benefits": p.get("benefits"),
            "score": it["score"],
            "score_detail": it["score_detail"],
        }
        cands.append({k: v for k, v in cand.items() if k in ("post_id", "score_detail") or v not in (None, [], "")})
    profile = {k: user.get(k) for k in
               ("grade", "major", "interests", "preferred_types", "skills", "awards", "experiences",
                "team_preference", "mode_preference") if user.get(k) not in (None, [], "", "무관")}
    profile.update({k: v for k, v in (extra or {}).items() if v})
    return (
        "사용자 프로필:\n" + _compact(profile)
        + "\n\n후보 공고(점수순, score는 규칙 기반 사전 점수):\n" + _compact(cands)
        + "\n\n[평가 기준] 순서대로 후보를 다시 정렬하고 각각 fit과 reason을 써라. "
        '다음 JSON 배열만 출력해라: [{"post_id": "...", "fit": "높음|보통|낮음", "reason": "1~2문장"}]. '
        "배열의 순서가 최종 순위다. 모든 후보를 한 번씩만 포함하고, 입력에 없는 내용은 쓰지 마라."
    )


def _norm_fit(value):
    if not isinstance(value, str):
        return None
    v = value.strip().lower()
    v = _FIT_ALIASES.get(v, value.strip())
    return v if v in FIT_LEVELS else None


_DEADLINE_SENT = re.compile(r"[^.!?]*(?:D-\d+|D-day|디데이|마감일|마감까지|상시 모집)[^.!?]*[.!?]?")


def clean_reason(reason):
    cleaned = _DEADLINE_SENT.sub("", reason).strip()
    return cleaned or reason.strip()


def limit_reason(reason, max_sentences=REASON_MAX_SENTENCES, max_chars=REASON_MAX_CHARS):
    sents = [x.strip() for x in re.split(r"(?<=[.!?])\s+", reason.strip()) if x.strip()]
    text = " ".join(sents[:max_sentences])
    if len(text) > max_chars and sents:
        text = sents[0]
    if len(text) > max_chars:
        cut = text[:max_chars - 1]
        text = (cut.rsplit(" ", 1)[0] if " " in cut else cut).rstrip(",. ") + "…"
    return text

UNGROUNDED_WORDS = ("상금", "만원", "경쟁률", "합격", "채용 연계", "정규직", "인턴 전환", "1등", "대상 수상",
                    "클릭", "저장한", "숨긴")
_NUMBER = re.compile(r"\d+(?:[.,]\d+)*")


def ungrounded(reason, post, user):
    source = json.dumps([post, user], ensure_ascii=False, default=str)
    flat = source.replace(",", "")
    for num in _NUMBER.findall(reason):
        if num.replace(",", "") not in flat:
            return f"입력에 없는 숫자: {num}"
    for word in UNGROUNDED_WORDS:
        if word in reason and word not in source:
            return f"입력에 없는 내용: {word}"
    return None


def parse_rerank(raw, valid_ids):
    text = raw.strip()
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text)
    data = json.loads(text)
    by_str = {str(v): v for v in valid_ids}
    if isinstance(data, dict):
        data = data.get("recommendations", data.get("results", []))
    if not isinstance(data, list):
        raise ValueError("JSON 배열이 아님")
    out, seen = [], set()
    for row in data:
        if not isinstance(row, dict):
            continue
        post_id, reason = by_str.get(str(row.get("post_id"))), row.get("reason")
        if post_id is not None and post_id not in seen and isinstance(reason, str) and reason.strip():
            out.append((post_id, _norm_fit(row.get("fit")), reason.strip()))
            seen.add(post_id)
    if not out:
        raise ValueError("유효한 항목이 없음")
    return out


def rerank(user, items, llm, today, cache=None, k=RERANK_K, drop_low_fit=True, extra=None):
    if llm is None or not items:
        return items, {"mode": "rule"}
    top = items[:k]
    key = hashlib.sha1(json.dumps(
        [user, [(i["post_id"], i["score"]) for i in top], LLM_SYSTEM, extra or {}], ensure_ascii=False, sort_keys=True,
        default=str).encode()).hexdigest()
    try:
        if cache is not None and key in cache:
            ranked = [tuple(r) if len(r) == 3 else (r[0], None, r[1]) for r in cache[key]]
        else:
            ranked = parse_rerank(llm(build_prompt(user, top, today, extra)), {i["post_id"] for i in top})
            if cache is not None:
                cache[key] = [list(r) for r in ranked]
    except Exception as e:
        return items, {"mode": "rule", "error": error_text(e), "error_code": error_code(e)}

    by_id = {i["post_id"]: i for i in top}
    result, dropped, bad = [], 0, 0
    for post_id, fit, reason in ranked:
        item = dict(by_id.pop(post_id))
        if drop_low_fit and fit == "낮음":
            dropped += 1
            continue
        text = limit_reason(clean_reason(reason))
        if ungrounded(text, item["_post"], user):
            bad += 1
        else:
            item["reason"] = text + deadline_suffix(item["_post"], today)
        if fit:
            item["fit"] = fit
        result.append(item)
    result.extend(by_id.values())
    info = {"mode": "llm"}
    if dropped:
        info["dropped_low_fit"] = dropped
    if bad:
        info["ungrounded"] = bad
    return result, info


def load_dotenv(path=None):
    paths = [path] if path else [
        os.path.join(os.getcwd(), ".env"),
        os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"),
    ]
    for p in paths:
        if not os.path.isfile(p):
            continue
        with open(p, encoding="utf-8-sig") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                k = k.strip()
                if k.startswith("export "):
                    k = k[len("export "):].strip()
                os.environ.setdefault(k, v.strip().strip('"').strip("'"))


def _schema_config(schema):
    from google.genai import types

    if not schema:
        return {}
    if "response_json_schema" in getattr(types.GenerateContentConfig, "model_fields", {}):
        return {"response_json_schema": schema}
    return {"response_schema": schema}


def gemini_llm(prompt, system=None, schema=None):
    if system is None:
        system, schema = LLM_SYSTEM, schema or RERANK_SCHEMA
    from google import genai
    from google.genai import types

    load_dotenv()
    key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY 환경변수가 없습니다")
    start = time.monotonic()
    timeout_ms = GEMINI_TIMEOUT_MS
    for attempt in range(GEMINI_RETRIES):
        client = genai.Client(api_key=key, http_options=types.HttpOptions(timeout=timeout_ms))
        try:
            resp = client.models.generate_content(
                model=os.environ.get("GEMINI_MODEL", DEFAULT_GEMINI_MODEL),
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system, temperature=0, response_mime_type="application/json",
                    **_schema_config(schema)),
            )
            return resp.text
        except Exception as e:
            wait = 1.5 * (attempt + 1)
            left = GEMINI_BUDGET_S - (time.monotonic() - start) - wait
            if getattr(e, "code", None) in GEMINI_NO_RETRY_CODES or attempt == GEMINI_RETRIES - 1 or left < 3:
                raise
            timeout_ms = int(min(GEMINI_TIMEOUT_MS, left * 1000))
            time.sleep(wait)


def _similarities(backend, texts):
    embedder = get_embedder(backend)
    if hasattr(embedder, "similarities"):
        return embedder.similarities(texts)
    vecs = embedder.fit_transform(texts)
    return vecs[1:] @ vecs[0]


HISTORY_FIELDS = (("saved", "saved_post_ids"), ("clicked", "clicked_post_ids"), ("hidden", "hidden_post_ids"))


def collect_history(user, postings, cfg):
    by_id = {str(pid(p)): p for p in postings}
    limit = cfg["history"]["max_items"]
    out, not_found, seen = {}, [], set()
    for kind, field in HISTORY_FIELDS:
        ids = [str(i) for i in (user.get(field) or [])][-limit:] if limit > 0 else []
        posts = []
        for i in ids:
            if i not in by_id:
                not_found.append(i)
            elif kind == "hidden":
                posts.append(by_id[i])
            elif i not in seen:
                posts.append(by_id[i])
                seen.add(i)
        out[kind] = posts
    return out, sorted(set(not_found))


def _query_sims(backend, queries, docs):
    if not queries:
        return np.zeros((0, len(docs)))
    embedder = get_embedder(backend)
    if hasattr(embedder, "similarities"):
        return np.vstack([embedder.similarities([q] + docs) for q in queries])
    vecs = embedder.fit_transform(list(queries) + list(docs))
    return vecs[:len(queries)] @ vecs[len(queries):].T


def tag_jaccard(a, b):
    ta = {t.strip().lower() for t in a.get("tags", []) if t and t.strip()}
    tb = {t.strip().lower() for t in b.get("tags", []) if t and t.strip()}
    return len(ta & tb) / len(ta | tb) if ta | tb else 0.0


def _post_sims(backend, refs, cands, docs):
    emb = _query_sims(backend, [posting_text(p) for p in refs], docs)
    tags = np.array([[tag_jaccard(r, c) for c in cands] for r in refs])
    return (emb + tags) / 2


def _interest_sims(backend, user, cfg, hist, docs, cands):
    base = _similarities(backend, [user_text(user, cfg["user_text"], cfg.get("expand_categories"))] + docs)
    h = cfg["history"]
    liked = [(p, h["saved"]) for p in hist["saved"]] + [(p, h["clicked"]) for p in hist["clicked"]]
    liked = [(p, w) for p, w in liked if w > 0]
    like_sim = hide_sim = None
    final = base
    if liked and h["blend"] > 0:
        m = _post_sims(backend, [p for p, _ in liked], cands, docs)
        w = np.array([w for _, w in liked])[:, None]
        like_sim = (m * w).sum(axis=0) / w.sum()
        blend = h["blend"] * min(1.0, float(w.sum()))
        final = (1 - blend) * base + blend * like_sim
    if hist["hidden"]:
        hide_sim = _post_sims(backend, hist["hidden"], cands, docs).max(axis=0)
    return final, base, like_sim, hide_sim


def score_candidates(user, postings, backend, today, cfg, info=None):
    info = {} if info is None else info
    info["backend_used"] = backend
    hist, not_found = collect_history(user, postings, cfg)
    hidden_ids = {str(pid(p)) for p in hist["hidden"]}
    info["history"] = {"saved": len(hist["saved"]), "clicked": len(hist["clicked"]), "hidden": len(hist["hidden"]),
                       "not_found": not_found}
    info["prompt_extra"] = {
        "liked_titles": [p["title"] for p in (hist["saved"] + hist["clicked"])[-5:]],
        "hidden_titles": [p["title"] for p in hist["hidden"][-5:]],
    }
    candidates, excluded = [], []
    for post in postings:
        why = "숨긴 공고" if str(pid(post)) in hidden_ids else hard_filter(user, post, today)
        (excluded.append({"post_id": pid(post), "reason": why}) if why else candidates.append(post))

    items = []
    if not candidates:
        return items, excluded
    docs = [posting_text(p) for p in candidates]
    try:
        sims, base, like_sim, hide_sim = _interest_sims(backend, user, cfg, hist, docs, candidates)
    except Exception as e:
        if backend == "tfidf":
            raise
        info["backend_used"], info["embedding_error"] = "tfidf", error_text(e)
        backend = "tfidf"
        sims, base, like_sim, hide_sim = _interest_sims(backend, user, cfg, hist, docs, candidates)
    order = np.argsort(-sims)[:STAGE2_TOP_K]
    min_sim = (cfg["min_interest"] or {}).get(backend)
    weights = weights_for(cfg, backend)
    for idx in order:
        post, sim = candidates[idx], float(sims[idx])
        tags_hit = tag_match(user, post) > 0
        if min_sim is not None and sim < min_sim and not tags_hit and post.get("tags"):
            continue
        qual, matched = history_match(user, post, cfg["qual_floor"])
        detail = {
            "interest_similarity": round(max(sim, 0.0), 3),
            "tag_match": round(tag_match(user, post), 3),
            "qualification_match": round(qual, 3),
            "major_fit": round(major_fit(user, post), 3),
            "type_preference": round(type_preference(user, post), 3),
            "preference_match": round(preference_match(user, post), 3),
            "deadline_urgency": round(deadline_urgency(post, today), 3),
        }
        score = sum(weights.get(k, 0) * detail[k] for k in weights)
        if like_sim is not None:
            detail["profile_similarity"] = round(max(float(base[idx]), 0.0), 3)
            detail["history_similarity"] = round(max(float(like_sim[idx]), 0.0), 3)
        if hide_sim is not None:
            detail["hidden_similarity"] = round(max(float(hide_sim[idx]), 0.0), 3)
            score -= cfg["history"]["hidden_penalty"] * detail["hidden_similarity"]
        items.append({
            "post_id": pid(post),
            "title": post["title"],
            "type": post["type"],
            "link": post.get("link"),
            "deadline_type": post.get("deadline_type"),
            "score": round(score, 3),
            "score_detail": detail,
            "reason": build_reason(user, post, detail, matched, today),
            "deadline": post.get("deadline"),
            "_post": post,
        })
    items.sort(key=lambda r: r["score"], reverse=True)
    return items, excluded


EXCLUDE_HINTS = {
    "희망 유형 아님": "희망 유형을 더 선택하면 추천받을 수 있는 공고가 늘어나요.",
    "마감 지남": "지금 모집 중인 공고가 없어요. 새 공고가 올라오면 다시 추천해 드릴게요.",
    "학년 자격 불충족": "학년 조건이 맞는 공고가 없어요.",
    "전공 자격 불충족": "전공 조건이 맞는 공고가 없어요.",
}


def has_history(user):
    return any(user.get(k) for k in ("skills", "awards", "experiences"))


def build_notices(user, total, excluded, recs, top_n, rerank_info, emb_info, llm_requested):
    out = []

    def add(code, message, level="info"):
        out.append({"code": code, "level": level, "message": message})

    eligible = total - len(excluded)
    if total == 0:
        add("no_postings", "지금 볼 수 있는 공고가 없어요.")
    elif eligible == 0:
        counts = Counter(e["reason"] for e in excluded).most_common()
        detail = ", ".join(f"{r} {n}건" for r, n in counts)
        add("all_excluded", f"조건에 맞는 공고가 없어요({detail}). " + EXCLUDE_HINTS.get(counts[0][0], ""))
    elif not recs:
        add("no_relevant", f"지원 가능한 공고 {eligible}개 중 관심 분야와 맞는 공고를 찾지 못했어요. "
                           "관심 분야를 더 구체적으로 적거나 추가해 보세요.")
    elif len(recs) < top_n:
        add("few_results", f"조건과 관심 분야에 맞는 공고가 {len(recs)}개 있어요.")

    if not has_history(user):
        add("new_user", "수상·활동 이력을 입력하면 우대 조건까지 반영해서 추천해 드려요.")
    if llm_requested and rerank_info.get("mode") == "rule" and "error" in rerank_info:
        add("llm_fallback", "AI 추천을 잠시 쓸 수 없어 기본 추천 순서로 보여드려요.", "warning")
    if emb_info.get("embedding_error"):
        add("embedding_fallback", "기본 유사도 계산 방식으로 추천했어요. 결과가 평소와 조금 다를 수 있어요.", "warning")
    return out


def pairwise_sims(backend, texts):
    if len(texts) < 2:
        return np.ones((len(texts), len(texts)))
    vecs = get_embedder(backend).fit_transform(texts)
    return vecs @ vecs.T


def mmr_order(scores, sims, lam, min_sim=0.0):
    n = len(scores)
    if n < 2 or lam >= 1:
        return list(range(n))
    s = np.asarray(scores, dtype=float)
    rel = s / s.max() if s.max() > 0 else np.ones(n)
    sim = np.where(np.asarray(sims) >= min_sim, sims, 0.0)
    chosen, left = [], list(range(n))
    while left:
        best = max(left, key=lambda i: (lam * rel[i] - (1 - lam) * (max(sim[i][j] for j in chosen) if chosen else 0.0),
                                        -i))
        chosen.append(best)
        left.remove(best)
    return chosen


def diversify(items, backend, cfg):
    lam = cfg["mmr_lambda"]
    if lam >= 1 or len(items) < 3:
        return items
    sims = pairwise_sims(backend, [posting_text(i["_post"]) for i in items])
    min_sim = (cfg.get("mmr_min_sim") or {}).get(backend, 0.0) or 0.0
    return [items[i] for i in mmr_order([i["score"] for i in items], sims, lam, min_sim)]


def recommend(request, backend="tfidf", today=None, llm=None, cache=None, config=None):
    today = today or current_date()
    cfg = make_config(config)
    user, postings, top_n = request["user"], request["postings"], request.get("top_n", 5)

    emb_info = {}
    items, excluded = score_candidates(user, postings, backend, today, cfg, info=emb_info)
    items = diversify(items, emb_info["backend_used"], cfg)

    items, rerank_info = rerank(user, items, llm, today, cache,
                                k=max(cfg["rerank_k"], top_n), drop_low_fit=cfg["drop_low_fit"],
                                extra=emb_info.get("prompt_extra"))

    recs = []
    for rank, it in enumerate(items[:top_n], 1):
        row = {k: v for k, v in it.items() if k != "_post"}
        row["rank"] = rank
        recs.append(row)
    return {
        "user_id": user["user_id"],
        "generated_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "rerank": rerank_info,
        "recommendations": recs,
        "excluded": excluded,
        "backend": emb_info["backend_used"],
        "personalization": emb_info["history"],
        "summary": {"total": len(postings), "excluded": len(excluded),
                    "eligible": len(postings) - len(excluded), "shown": len(recs)},
        "notices": build_notices(user, len(postings), excluded, recs, top_n, rerank_info, emb_info, llm is not None),
    }


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("request_json")
    ap.add_argument("--backend", default="st", choices=["tfidf", "st"])
    ap.add_argument("--llm", default="none", choices=["none", "gemini"])
    ap.add_argument("--cache", action="store_true", help="LLM 결과를 .rerank_cache.json에 저장해 재사용")
    args = ap.parse_args()

    with open(args.request_json, encoding="utf-8") as f:
        req = json.load(f)

    cache, cache_path = None, os.path.join(HERE, ".rerank_cache.json")
    if args.cache:
        cache = json.load(open(cache_path, encoding="utf-8")) if os.path.exists(cache_path) else {}

    out = recommend(req, args.backend, llm=gemini_llm if args.llm == "gemini" else None, cache=cache)

    if cache is not None:
        with open(cache_path, "w", encoding="utf-8") as f:
            json.dump(cache, f, ensure_ascii=False)
    json.dump(out, sys.stdout, ensure_ascii=False, indent=2)
    print()
