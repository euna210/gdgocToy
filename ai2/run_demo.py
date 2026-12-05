import argparse
import json
import os

import recommender as rec

ap = argparse.ArgumentParser()
ap.add_argument("--backend", default="st", choices=["tfidf", "st"])
ap.add_argument("--llm", default="none", choices=["none", "gemini"])
ap.add_argument("--cache", action="store_true")
ap.add_argument("--top", type=int, default=5)
args = ap.parse_args()

with open(os.path.join(rec.DATA_DIR, "dummy_postings.json"), encoding="utf-8") as f:
    postings = json.load(f)
with open(os.path.join(rec.DATA_DIR, "dummy_profiles.json"), encoding="utf-8") as f:
    users = json.load(f)
titles = {rec.pid(p): p["title"] for p in postings}

cache_path = os.path.join(rec.HERE, ".rerank_cache.json")
cache = None
if args.cache:
    cache = json.load(open(cache_path, encoding="utf-8")) if os.path.exists(cache_path) else {}
llm = rec.gemini_llm if args.llm == "gemini" else None

for user in users:
    out = rec.recommend({"user": user, "postings": postings, "top_n": args.top}, args.backend, llm=llm, cache=cache)
    print("=" * 70)
    print(f"{user['user_id']} | {user['grade']}학년 {user['major']} | 관심: {', '.join(user['interests'])}"
          f" | 희망: {', '.join(user['preferred_types'])}")
    print(f"재랭킹: {out['rerank']['mode']}" + (f" ({out['rerank']['error']})" if "error" in out["rerank"] else "")
          + f" | 제외 {len(out['excluded'])}건")
    for rank, r in enumerate(out["recommendations"], 1):
        d = r["score_detail"]
        print(f"  {rank}. [{r['post_id'].rsplit('/', 1)[-1]}] {titles[r['post_id']]}  점수 {r['score']:.3f} "
              f"(관심 {d['interest_similarity']:.2f} / 이력 {d['qualification_match']:.2f} / 선호 {d['preference_match']:.2f})")
        print(f"     {r['reason']}")

if cache is not None:
    with open(cache_path, "w", encoding="utf-8") as f:
        json.dump(cache, f, ensure_ascii=False)