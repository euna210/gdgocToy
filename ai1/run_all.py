"""공고 일괄 분석 스크립트 (AI 1)

입력
  - ai1/data/samples/*.txt        공고 본문 (첫 줄에 `LINK: https://...` 를 적으면 링크로 저장)
  - ai1/data/samples/urls.txt     공고 주소 목록 (한 줄에 하나, `#` 로 시작하는 줄은 무시)

출력
  - ai1/data/results/<이름>_<버전>.json   공고 한 건의 분석 결과
  - ai1/data/results/failed_<버전>.txt    실패한 건과 이유
  - ai1/data/seed/postings_<버전>.json    성공한 결과를 하나로 합친 파일 (BE 전달용)

사용 예 (ai1 폴더에서 실행)
  python run_all.py v2                  처음 돌리기. 이미 결과가 있는 건은 건너뜀
  python run_all.py v2 --force          전부 다시 분석
  python run_all.py v2 --only-open      마감이 지난 공고는 합친 파일에서 제외
  python run_all.py v2 --delay 3        호출 사이 간격을 3초로
"""
import argparse
import hashlib
import json
import time
from datetime import date
from pathlib import Path

from services.extract import extract_from_url
from services.posting import analyze_text

BASE = Path(__file__).parent
SAMPLES = BASE / "data" / "samples"
RESULTS = BASE / "data" / "results"
SEED = BASE / "data" / "seed"

SKIP_FILES = {"urls.txt", "url_debug.txt"}  # 본문 파일이 아닌 txt


def load_inputs():
    """분석할 입력 목록을 (이름, 종류, 본문, 링크) 형태로 모은다."""
    items = []

    for path in sorted(SAMPLES.glob("*.txt")):
        if path.name in SKIP_FILES:
            continue
        text = path.read_text(encoding="utf-8")
        link = None
        first, _, rest = text.partition("\n")
        if first.strip().upper().startswith("LINK:"):
            link = first.split(":", 1)[1].strip() or None
            text = rest
        items.append({"name": path.stem, "kind": "text", "text": text, "link": link})

    urls_file = SAMPLES / "urls.txt"
    if urls_file.exists():
        for line in urls_file.read_text(encoding="utf-8").splitlines():
            url = line.strip()
            if not url or url.startswith("#"):
                continue
            tag = hashlib.md5(url.encode("utf-8")).hexdigest()[:8]  # 순서가 바뀌어도 이름이 유지됨
            items.append({"name": f"url_{tag}", "kind": "url", "text": None, "link": url})

    return items


def analyze_item(item):
    if item["kind"] == "url":
        text = extract_from_url(item["link"])
        return analyze_text(text, link=item["link"], source_format="url")
    return analyze_text(item["text"], link=item["link"], source_format="text")


def is_expired(result, today):
    d = result.get("deadline")
    return result.get("deadline_type") == "날짜" and bool(d) and d < today


def main():
    parser = argparse.ArgumentParser(description="공고 일괄 분석")
    parser.add_argument("version", nargs="?", default="v1", help="결과 파일에 붙일 버전 이름")
    parser.add_argument("--force", action="store_true", help="이미 있는 결과도 다시 분석")
    parser.add_argument("--only-open", action="store_true", help="마감이 지난 공고는 합친 파일에서 제외")
    parser.add_argument("--delay", type=float, default=2.0, help="분석 사이 대기 시간(초)")
    args = parser.parse_args()

    items = load_inputs()
    if not items:
        raise SystemExit(f"분석할 공고가 없어요. {SAMPLES} 에 .txt 파일이나 urls.txt 를 넣어 주세요.")

    RESULTS.mkdir(parents=True, exist_ok=True)
    SEED.mkdir(parents=True, exist_ok=True)
    today = date.today().isoformat()

    done, failed, expired = [], [], []

    for i, item in enumerate(items, 1):
        out_file = RESULTS / f"{item['name']}_{args.version}.json"
        label = f"[{i}/{len(items)}] {item['name']}"

        if out_file.exists() and not args.force:
            result = json.loads(out_file.read_text(encoding="utf-8"))
            print(f"{label} 건너뜀 (이미 결과 있음)")
        else:
            try:
                result = analyze_item(item)
            except Exception as e:
                reason = str(e).replace("\n", " ")[:150]
                failed.append((item["name"], reason))
                print(f"{label} [실패] {reason}")
                time.sleep(args.delay)
                continue
            out_file.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
            print(
                f"{label} [완료] {result.get('type')} | 마감 {result.get('deadline')} "
                f"({result.get('deadline_type')}) | tags={result.get('tags')}"
            )
            time.sleep(args.delay)

        if is_expired(result, today):
            expired.append(item["name"])
            if args.only_open:
                continue
        done.append(result)

    merged = SEED / f"postings_{args.version}.json"
    merged.write_text(json.dumps(done, ensure_ascii=False, indent=2), encoding="utf-8")

    if failed:
        report = RESULTS / f"failed_{args.version}.txt"
        report.write_text("\n".join(f"{n}\t{r}" for n, r in failed), encoding="utf-8")

    print("\n===== 요약 =====")
    print(f"전체 {len(items)}건 | 합친 파일에 {len(done)}건 | 실패 {len(failed)}건 | 마감 지남 {len(expired)}건")
    if expired:
        print("마감 지난 공고:", ", ".join(expired), "(--only-open 이면 제외돼요)")
    if failed:
        print("실패 목록은", RESULTS / f"failed_{args.version}.txt", "에 저장했어요. 잠시 뒤 다시 실행하면 실패한 건만 다시 시도해요.")
    print("합친 파일:", merged)


if __name__ == "__main__":
    main()