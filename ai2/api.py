import hashlib
import json
import logging
import os
import re
import time
from collections import OrderedDict
from datetime import datetime
from typing import Literal, Optional

from fastapi import FastAPI, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from jsonschema import Draft202012Validator
from starlette.exceptions import HTTPException as StarletteHTTPException

import recommender as rec

MAX_TOP_N = 20
ALL_TYPES = ["공모전", "인턴십", "장학금", "대외활동"]

POSTING_FIELDS = {
    "deadlineType": "deadline_type",
    "applyStart": "apply_start",
    "deadlineNote": "deadline_note",
    "eligibilityText": "eligibility_text",
    "minGrade": "min_grade",
    "maxGrade": "max_grade",
    "allowedMajors": "allowed_majors",
    "requiredDocuments": "required_documents",
    "activityPeriod": "activity_period",
    "targetGroup": "target_group",
    "imageUrl": "image_url",
    "createdAt": "created_at",
    "teamType": "team_type",
}
SPEC_FIELDS = {v: k for k, v in POSTING_FIELDS.items()}
LIST_FIELDS = ("tags", "eligibility_text", "allowed_majors", "preferred", "required_documents")
SERVER_ERROR = "추천 서버 내부 오류입니다. 잠시 후 다시 시도해 주세요."


def _load_json(path):
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _pick_default_backend():
    wanted = os.environ.get("RECOMMENDER_BACKEND", "st")
    if wanted != "st":
        return wanted, None
    try:
        rec.get_embedder("st")
        return "st", None
    except Exception as e:
        return "tfidf", f"st 사용 불가, tfidf로 대체: {type(e).__name__}: {e}"


def _pick_default_llm():
    value = os.environ.get("RECOMMENDER_LLM", "gemini").strip().lower()
    return value if value in ("none", "gemini") else "gemini"


DEFAULT_BACKEND, BACKEND_WARNING = _pick_default_backend()
DEFAULT_LLM = _pick_default_llm()
PROFILE_VALIDATOR = Draft202012Validator(_load_json(os.path.join(rec.SCHEMA_DIR, "user_profile.schema.json")))
POSTING_VALIDATOR = Draft202012Validator(_load_json(os.path.join(rec.SCHEMA_DIR, "job_posting.schema.json")))
DUMMY_POSTINGS = _load_json(os.path.join(rec.DATA_DIR, "dummy_postings.json")) or []
RERANK_CACHE = rec.TTLCache(maxsize=500, ttl=6 * 3600)
GEMINI = rec.LLMGuard(lambda prompt, **kw: rec.gemini_llm(prompt, **kw), cooldown=60)

log = logging.getLogger("ai2.api")
app = FastAPI(title="AI 공모전 탐색 - 추천 API (AI 파트 2)")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
                   expose_headers=["X-Elapsed-Ms"])


def _camel(d):
    return {re.sub(r"_([a-z])", lambda m: m.group(1).upper(), k): v for k, v in d.items()}


def _strings(value):
    return [v for v in value if isinstance(v, str) and v.strip()] if isinstance(value, list) else []


def _dedupe(items):
    out, seen = [], set()
    for x in items:
        key = x.strip().lower()
        if key not in seen:
            out.append(x)
            seen.add(key)
    return out


def to_internal_posting(post):
    out = {POSTING_FIELDS.get(k, k): v for k, v in post.items()}
    for k in LIST_FIELDS:
        if out.get(k) is None:
            out[k] = []
    if not out.get("participation") and out.get("team_type") in ("팀", "개인", "둘다"):
        out["participation"] = out["team_type"]
    if out.get("participation") == "둘다":
        out["participation"] = "무관"
    return out


def to_spec_posting(post):
    out = {SPEC_FIELDS.get(k, k): v for k, v in post.items() if k != "source_format"}
    if out.get("participation") == "무관":
        out["participation"] = "둘다"
    if out.get("mode") == "무관":
        out["mode"] = None
    return out


def to_internal_user(profile, spec_postings=()):
    activities = profile.get("activities") or ""
    items = [a.strip() for a in re.split(r"[,\n;·]", activities) if a.strip()]
    user = {
        "user_id": str(profile.get("id", "me")),
        "grade": profile["grade"],
        "major": profile["major"],
        "interests": _dedupe(_strings(profile.get("interestKeywords")) + _strings(profile.get("interests"))),
        "preferred_types": profile.get("preferredTypes") or ALL_TYPES,
        "skills": _strings(profile.get("skills")),
        "awards": _strings(profile.get("awards")),
        "experiences": items,
    }
    scrapped = [p["id"] for p in spec_postings if p.get("scrapped") and p.get("id") is not None]
    if scrapped:
        user["saved_post_ids"] = scrapped
    if profile.get("teamPreference") in ("팀", "개인"):
        user["team_preference"] = profile["teamPreference"]
    if profile.get("modePreference") in ("온라인", "오프라인"):
        user["mode_preference"] = profile["modePreference"]
    return user


def fit_info(user, post):
    met = []
    lo, hi = post.get("min_grade"), post.get("max_grade")
    if lo and hi:
        met.append(f"{lo}~{hi}학년")
    elif lo:
        met.append(f"{lo}학년 이상")
    elif hi:
        met.append(f"{hi}학년 이하")
    if post.get("allowed_majors"):
        met.append(f"지원 가능 전공({user['major']})")
    _, matched = rec.history_match(user, post)
    unmet = [c for c in post.get("preferred", []) if c not in matched]
    return {"status": "partial" if unmet else "eligible", "met": met + matched, "unmet": unmet}


def to_spec_response(out, user, originals):
    recommendations = []
    for row in out["recommendations"]:
        spec_post, internal_post = originals[str(row["post_id"])]
        recommendations.append({
            "posting": spec_post,
            "score": round(min(1.0, max(0.0, row["score"])), 3),
            "fit": fit_info(user, internal_post),
            "reason": row["reason"],
            "rank": row["rank"],
            "aiFit": row.get("fit"),
            "scoreDetail": _camel(row["score_detail"]),
        })
    return {
        "recommendations": recommendations,
        "excluded": [{"postingId": e["post_id"], "reason": e["reason"]} for e in out["excluded"]],
        "notices": out["notices"],
        "summary": out["summary"],
        "rerank": _camel(out["rerank"]),
        "backend": out["backend"],
        "personalization": {"scrapped": out["personalization"]["saved"]},
        "generatedAt": out["generated_at"],
    }


class InputError(Exception):
    def __init__(self, errors):
        super().__init__(errors[0]["message"])
        self.errors = errors


def _bad_request(errors):
    first = errors[0]
    return JSONResponse(status_code=400, content={
        "message": f"입력 형식이 올바르지 않습니다({first['field']}: {first['message']})",
        "errors": errors,
    })


@app.exception_handler(InputError)
async def input_error(request: Request, exc: InputError):
    return _bad_request(exc.errors)


@app.exception_handler(RequestValidationError)
async def request_validation_error(request: Request, exc: RequestValidationError):
    return _bad_request([{"field": ".".join(str(x) for x in e.get("loc", [])), "message": str(e.get("msg"))}
                         for e in exc.errors()] or [{"field": "body", "message": "요청을 읽을 수 없습니다"}])


@app.exception_handler(StarletteHTTPException)
async def http_error(request: Request, exc: StarletteHTTPException):
    messages = {404: "요청한 주소를 찾을 수 없습니다", 405: "지원하지 않는 요청 방식입니다"}
    return JSONResponse(status_code=exc.status_code,
                        content={"message": messages.get(exc.status_code, "요청을 처리할 수 없습니다")})


@app.exception_handler(Exception)
async def unexpected_error(request: Request, exc: Exception):
    log.exception("처리 중 오류: %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"message": SERVER_ERROR})


@app.middleware("http")
async def add_elapsed_header(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Elapsed-Ms"] = f"{(time.perf_counter() - start) * 1000:.1f}"
    return response


def _schema_errors(validator, obj, where):
    return [{"field": where + ("." + ".".join(map(str, e.path)) if e.path else ""), "message": e.message}
            for e in validator.iter_errors(obj)]


def _date_errors(post, where):
    errors = []
    if not isinstance(post, dict):
        return errors
    for field in ("deadline", "applyStart"):
        value = post.get(field)
        if isinstance(value, str):
            try:
                datetime.strptime(value, "%Y-%m-%d")
            except ValueError:
                errors.append({"field": f"{where}.{field}", "message": f"없는 날짜입니다: {value}"})
    return errors


_VALID_POSTINGS = OrderedDict()
MAX_VALID_POSTINGS = 20_000


def _posting_schema_errors(post, where):
    try:
        key = hashlib.sha1(json.dumps(post, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    except (TypeError, ValueError):
        key = None
    if key is not None and key in _VALID_POSTINGS:
        _VALID_POSTINGS.move_to_end(key)
        return []
    errors = _schema_errors(POSTING_VALIDATOR, post, where)
    if not errors and key is not None:
        _VALID_POSTINGS[key] = True
        while len(_VALID_POSTINGS) > MAX_VALID_POSTINGS:
            _VALID_POSTINGS.popitem(last=False)
    return errors


def _profile_errors(profile):
    if profile is None:
        return [{"field": "profile", "message": "profile이 없습니다"}]
    errors = _schema_errors(PROFILE_VALIDATOR, profile, "profile")
    interests = profile.get("interests") if isinstance(profile, dict) else None
    if not errors and isinstance(interests, list) and not any(isinstance(i, str) and i.strip() for i in interests):
        errors.append({"field": "profile.interests", "message": "관심 분야를 한 개 이상 입력해야 합니다"})
    return errors


def validate_request(body):
    if not isinstance(body, dict):
        return [{"field": "body", "message": "JSON 객체여야 합니다"}]
    errors = _profile_errors(body.get("profile"))

    postings = body.get("postings")
    if postings is not None:
        if not isinstance(postings, list):
            errors.append({"field": "postings", "message": "배열이어야 합니다"})
        else:
            seen = {}
            for i, post in enumerate(postings):
                where = f"postings[{i}]"
                errors += _posting_schema_errors(post, where)
                errors += _date_errors(post, where)
                if isinstance(post, dict) and post.get("id") is None and not post.get("link"):
                    errors.append({"field": where, "message": "id 또는 link 중 하나는 있어야 합니다"})
                elif isinstance(post, dict):
                    key = str(rec.pid(post))
                    if key in seen:
                        errors.append({"field": where, "message": f"공고 ID가 postings[{seen[key]}]와 같습니다: {key}"})
                    seen.setdefault(key, i)

    top_n = body.get("topN", 5)
    if not isinstance(top_n, int) or isinstance(top_n, bool) or not 1 <= top_n <= MAX_TOP_N:
        errors.append({"field": "topN", "message": f"1~{MAX_TOP_N} 사이 정수여야 합니다"})
    return errors


@app.get("/health")
def health():
    out = {"status": "ok", "backend": DEFAULT_BACKEND, "llmDefault": DEFAULT_LLM, "dummyPostings": len(DUMMY_POSTINGS),
           "llm": _camel(GEMINI.stats()), "cache": {"recommend": RERANK_CACHE.stats()}}
    if BACKEND_WARNING:
        out["warning"] = BACKEND_WARNING
    return out


@app.get("/postings")
def postings():
    return [to_spec_posting(p) for p in DUMMY_POSTINGS]


@app.post("/recommend")
def recommend(
    body: dict,
    backend: Optional[Literal["tfidf", "st"]] = Query(None),
    llm: Optional[Literal["none", "gemini"]] = Query(None),
):
    errors = validate_request(body)
    if errors:
        raise InputError(errors)

    if body.get("postings") is None:
        pairs = [(to_spec_posting(p), p) for p in DUMMY_POSTINGS]
    else:
        pairs = [(p, to_internal_posting(p)) for p in body["postings"]]
    user = to_internal_user(body["profile"], [spec for spec, _ in pairs])
    originals = {str(rec.pid(internal)): (spec, internal) for spec, internal in pairs}

    out = rec.recommend(
        {"user": user, "postings": [internal for _, internal in pairs], "top_n": body.get("topN", 5)},
        backend=backend or DEFAULT_BACKEND,
        llm=GEMINI if (llm or DEFAULT_LLM) == "gemini" else None,
        cache=RERANK_CACHE,
    )
    return to_spec_response(out, user, originals)
