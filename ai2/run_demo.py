import argparse
import json
import os

ap = argparse.ArgumentParser()
ap.add_argument("--backend", default="st", choices=["tfidf", "st"])
ap.add_argument("--llm", default="none", choices=["none", "gemini"])
ap.add_argument("--cache", action="store_true")
ap.add_argument("--raw", action="store_true")
ap.add_argument("--top", type=int, default=5)
ap.add_argument("--today", default=None)
ap.add_argument("--user", default=None)
ap.add_argument("--scrap", default="")
args = ap.parse_args()

if args.today:
    os.environ["RECOMMENDER_TODAY"] = args.today
else:
    os.environ.setdefault("RECOMMENDER_TODAY", "2026-11-23")

import recommender as rec

with open(os.path.join(rec.DATA_DIR, "dummy_postings.json"), encoding="utf-8") as f:
    postings = json.load(f)
with open(os.path.join(rec.DATA_DIR, "dummy_profiles.json"), encoding="utf-8") as f:
    users = json.load(f)
if args.user:
    users = [u for u in users if u["user_id"] == args.user]
    if not users:
        raise SystemExit(f"{args.user} 사용자가 dummy_profiles.json에 없습니다")
titles = {rec.pid(p): p["title"] for p in postings}


def ids(text):
    return [x.strip() for x in text.split(",") if x.strip()]


cache_path = os.path.join(rec.HERE, ".rerank_cache.json")
cache = None
if args.cache:
    cache = {}
    if os.path.exists(cache_path):
        with open(cache_path, encoding="utf-8") as f:
            cache = json.load(f)


def gemini_with_raw(prompt):
    text = rec.gemini_llm(prompt)
    print("--- Gemini 원문 ---")
    print(text)
    print("-------------------")
    return text


llm = None
if args.llm == "gemini":
    llm = gemini_with_raw if args.raw else rec.gemini_llm

print(f"기준일 {rec.current_date()} | 임베딩 {args.backend} | LLM {args.llm}")
for user in users:
    user = dict(user)
    if ids(args.scrap):
        user["saved_post_ids"] = ids(args.scrap)
    request = {"user": user, "postings": postings, "top_n": args.top}
    out = rec.recommend(request, args.backend, llm=llm, cache=cache)
    info = out["rerank"]
    print("=" * 70)
    print(f"{user['user_id']} | {user['grade']}학년 {user['major']} | 관심: {', '.join(user['interests'])}"
          f" | 희망: {', '.join(user['preferred_types'])}")
    extra = [f"{k} {info[k]}" for k in ("dropped_low_fit", "ungrounded") if info.get(k)]
    pers = out.get("personalization") or {}
    if pers.get("saved") or pers.get("not_found"):
        print(f"스크랩 {pers.get('saved', 0)}개 반영"
              + (f" / 목록에 없는 ID {pers['not_found']}" if pers.get("not_found") else ""))
    print(f"재랭킹: {info['mode']}" + (f" ({info['error']})" if "error" in info else "")
          + (f" [{', '.join(extra)}]" if extra else "") + f" | 제외 {len(out['excluded'])}건"
          + f" | 백엔드 {out.get('backend')}")
    for n in out.get("notices", []):
        print(f"  * {n['message']}")
    for rank, r in enumerate(out["recommendations"], 1):
        d = r["score_detail"]
        fit = f" [{r['fit']}]" if r.get("fit") else ""
        print(f"  {rank}. [{r['post_id']}] {titles.get(r['post_id'], r.get('title'))}{fit}  점수 {r['score']:.3f} "
              f"(관심 {d['interest_similarity']:.2f} / 태그 {d['tag_match']:.2f} / 우대 {d['qualification_match']:.2f}"
              f" / 전공 {d['major_fit']:.2f} / 유형 {d['type_preference']:.2f})")
        print(f"     {r['reason']}")

if cache is not None:
    with open(cache_path, "w", encoding="utf-8") as f:
        json.dump(cache, f, ensure_ascii=False)
