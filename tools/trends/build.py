#!/usr/bin/env python3
"""きょうのトレンド統計 (trends/index.html) をつくるスクリプト。

GitHub Actions から約15分ごとに実行される。live.json はページが開いたまま再読み込みするためのもの。標準ライブラリのみ使用。
- Google 急上昇ワード (Trends RSS, 日本・アメリカ)
- Wikipedia 閲覧数ランキング (Wikimedia Analytics API, 日本語版・英語版, 前日分)
- Wikipedia 日本語版の日別閲覧数 (過去30日)
- Bluesky 公式のトレンド (app.bsky.unspecced.getTrends) と投稿数の推移（英語版。日本語版は取れないときの予備）
- Bluesky の日本語の投稿から独自に集計した「伸びている言葉」（日本語版。bsky_ja.py）
ジャンルは genre_overrides.json → Wikidata → ニュース見出しのキーワード の順で決める。
どれかの取得に失敗したときは、前回の trends/data.json の内容をそのまま使う。
"""
import datetime as dt
import json
import re
import sys
import time
import urllib.parse as up
import urllib.request as ur
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT_DIR = ROOT / "trends"
OUT_DIR_EN = ROOT / "en" / "trends"
JA_SRCS = ("google_jp", "wiki_ja", "bsky", "x_jp")
EN_SRCS = ("google_us", "wiki_en", "bsky")
PREFS = ["北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県", "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県",
         "東京都", "神奈川県", "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県", "三重県",
         "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県", "鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県",
         "香川県", "愛媛県", "高知県", "福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"]
# Google 急上昇の地域（日本語版は全国＋都道府県、英語版は英語圏の国）
REGIONS_JA = [("JP", "全国")] + [(f"JP-{i:02d}", n) for i, n in enumerate(PREFS, 1)]
REGIONS_EN = [("US", "United States"), ("GB", "United Kingdom"), ("CA", "Canada"), ("AU", "Australia"), ("IN", "India"),
              ("IE", "Ireland"), ("NZ", "New Zealand"), ("SG", "Singapore"), ("PH", "Philippines"), ("ZA", "South Africa"),
              ("NG", "Nigeria")]
MON_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
UA = "trend-stats-bot/1.0 (+https://sk-info-eng.github.io/trends/)"
JST = dt.timezone(dt.timedelta(hours=9))
US_ET = ZoneInfo("America/New_York")

GENRES = ["エンタメ", "スポーツ", "政治・社会", "事件・事故", "経済・テック", "国際", "歴史・文化", "その他"]


def get(url, tries=3):
    for i in range(tries):
        try:
            req = ur.Request(url, headers={"User-Agent": UA, "Accept-Language": "ja,en;q=0.8"})
            with ur.urlopen(req, timeout=30) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            if getattr(e, "code", None) == 404:
                raise
            print(f"  retry {i + 1}: {url} ({e})", file=sys.stderr)
            time.sleep(2 + i * 3)
    raise RuntimeError(f"failed: {url}")


def get_json(url):
    return json.loads(get(url))


# ---------------------------------------------------------------- sources
HT = "{https://trends.google.com/trending/rss}"


def google_trends(geo):
    root = ET.fromstring(get(f"https://trends.google.com/trending/rss?geo={geo}"))
    items = []
    for it in root.iter("item"):
        title = (it.findtext("title") or "").strip()
        traffic = (it.findtext(f"{HT}approx_traffic") or "").strip()
        num = int(re.sub(r"[^0-9]", "", traffic) or 0)
        news = [(n.findtext(f"{HT}news_item_title") or "") for n in it.findall(f"{HT}news_item")]
        if title:
            items.append({"term": title, "value": num, "valueLabel": traffic or "-", "news": news})
    if not items:
        raise RuntimeError(f"no items for {geo}")
    return items


SKIP = re.compile(
    r"^(メインページ|Main_Page|特別:|Special:|Wikipedia:|ファイル:|File:|Portal:|Help:|ヘルプ:|Template:|"
    r"Category:|カテゴリ:|プロジェクト:|ポータル:|User:|利用者:|Talk:|ノート:|ウィキペディア$|Wikipedia$|-$|Undefined$)"
)


def wiki_top(project, n=25):
    today = dt.datetime.now(dt.timezone.utc).date()
    for back in range(1, 5):
        d = today - dt.timedelta(days=back)
        url = f"https://wikimedia.org/api/rest_v1/metrics/pageviews/top/{project}/all-access/{d:%Y/%m/%d}"
        try:
            j = get_json(url)
        except Exception as e:  # noqa: BLE001
            print(f"  {project} {d}: {e}", file=sys.stderr)
            continue
        arts = [a for a in j["items"][0]["articles"] if not SKIP.match(a["article"])][:n]
        items = [{"term": a["article"], "value": a["views"], "valueLabel": f'{a["views"]:,}', "news": []} for a in arts]
        try:  # 前の日の順位（上位1000件の中）と比べて、上がった・下がった・初登場を出す
            pd = d - dt.timedelta(days=1)
            pj = get_json(f"https://wikimedia.org/api/rest_v1/metrics/pageviews/top/{project}/all-access/{pd:%Y/%m/%d}")
            prank = {a["article"]: i for i, a in enumerate((a for a in pj["items"][0]["articles"] if not SKIP.match(a["article"])), 1)}
            for it in items:
                if it["term"] in prank:
                    it["prev"] = prank[it["term"]]
                else:
                    it["new"] = True
        except Exception as e:  # noqa: BLE001
            print(f"  {project} previous day: {e}", file=sys.stderr)
        return d, items
    raise RuntimeError(f"no top data for {project}")


def wiki_daily(project, days=30):
    end = dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=1)
    start = end - dt.timedelta(days=days - 1)
    url = (f"https://wikimedia.org/api/rest_v1/metrics/pageviews/aggregate/{project}/all-access/user/daily/"
           f"{start:%Y%m%d}00/{end:%Y%m%d}00")
    j = get_json(url)
    out = [{"date": f'{i["timestamp"][:4]}-{i["timestamp"][4:6]}-{i["timestamp"][6:8]}', "views": i["views"]} for i in j["items"]]
    if not out:
        raise RuntimeError("no daily data")
    return out


BSKY_GENRE = {"entertainment": "エンタメ", "video-games": "エンタメ", "culture": "エンタメ", "sports": "スポーツ",
              "politics": "政治・社会", "news": "政治・社会", "science": "経済・テック", "technology": "経済・テック",
              "tech": "経済・テック", "business": "経済・テック", "other": "その他"}


def bsky_trends():
    j = get_json("https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrends?limit=15")
    items = []
    for tr in j.get("trends", []):
        name = tr.get("displayName") or tr.get("topic") or ""
        if not name:
            continue
        n = int(tr.get("postCount") or 0)
        link = tr.get("link") or ""
        items.append({"term": name, "value": n, "valueLabel": f"{n:,}", "news": [],
                      "genre": BSKY_GENRE.get((tr.get("category") or "").lower(), "その他"),
                      "status": tr.get("status") or "", "startedAt": tr.get("startedAt") or "",
                      "link": ("https://bsky.app" + link) if link.startswith("/") else "https://bsky.app/"})
    if not items:
        raise RuntimeError("no bluesky trends")
    return items


X_WOEID_JP = 23424856


def x_trends():
    """X（旧Twitter）のトレンド（日本）。X_BEARER_TOKEN が無ければ取らない。1回 $0.01 なので間隔を空ける。"""
    import os
    token = os.environ.get("X_BEARER_TOKEN", "").strip()
    if not token:
        raise RuntimeError("X_BEARER_TOKEN not set")
    req = ur.Request(f"https://api.x.com/2/trends/by/woeid/{X_WOEID_JP}?max_trends=20&trend.fields=trend_name,tweet_count",
                     headers={"Authorization": f"Bearer {token}", "User-Agent": UA})
    with ur.urlopen(req, timeout=30) as r:
        j = json.loads(r.read())
    items = []
    for tr in j.get("data", []):
        name = (tr.get("trend_name") or "").strip()
        if not name:
            continue
        n = int(tr.get("tweet_count") or 0)
        items.append({"term": name, "value": n, "valueLabel": f"{n:,}" if n else "-", "news": [],
                      "link": "https://x.com/search?q=" + up.quote(name)})
    if not items:
        raise RuntimeError("no X trends")
    return items


# ---------------------------------------------------------------- genre
Q = lambda *ids: set(ids)  # noqa: E731
OCC = [
    ("スポーツ", Q("Q2066131", "Q10871364", "Q937857", "Q3665646", "Q19204627", "Q378622", "Q11513337", "Q13141064",
                 "Q10833314", "Q11774891", "Q14089670", "Q628099", "Q41583", "Q11338576", "Q13382519", "Q15117302",
                 "Q12299841", "Q13474373", "Q6665249", "Q16004471", "Q18515558", "Q10843402", "Q13381863", "Q3014296")),
    ("政治・社会", Q("Q82955", "Q372436", "Q193391", "Q47064", "Q189290", "Q1930187", "Q16533", "Q40348")),
    ("エンタメ", Q("Q33999", "Q10800557", "Q10798782", "Q2259451", "Q177220", "Q639669", "Q36834", "Q488205", "Q753110",
                "Q2405480", "Q4610556", "Q245068", "Q11481802", "Q947873", "Q1371925", "Q17125263", "Q3282637",
                "Q2526255", "Q28389", "Q855091", "Q386854", "Q130857", "Q191633", "Q18581305", "Q3501317",
                "Q15981151", "Q622807", "Q13235160", "Q3089940", "Q1191701")),
    ("経済・テック", Q("Q43845", "Q131524", "Q484876", "Q557880", "Q188094", "Q205375", "Q82594", "Q5482740", "Q806798")),
    ("歴史・文化", Q("Q36180", "Q6625963", "Q49757", "Q201788", "Q38142", "Q4964182", "Q1028181", "Q33231", "Q901",
                  "Q1281618", "Q11063", "Q169470", "Q593644", "Q39631", "Q482980", "Q214917")),
]
KIND = [
    ("事件・事故", Q("Q132821", "Q149086", "Q21480300", "Q2223653", "Q744913", "Q3839081", "Q8065", "Q7944", "Q168983",
                  "Q83267", "Q1144661", "Q2252077", "Q750215", "Q15061650", "Q1078765", "Q18663566", "Q3001412",
                  "Q2252088", "Q1194434")),
    ("スポーツ", Q("Q476028", "Q13393265", "Q16510064", "Q27020041", "Q500834", "Q18536594", "Q4498974", "Q17156793",
                 "Q1478437", "Q1344963", "Q46970", "Q4438121", "Q18608583", "Q40244", "Q2990593")),
    ("エンタメ", Q("Q11424", "Q5398426", "Q21191270", "Q63952888", "Q1107", "Q8274", "Q482994", "Q7366", "Q134556",
                "Q7889", "Q15416", "Q215380", "Q5741069", "Q2088357", "Q24856", "Q196600", "Q641066", "Q216337",
                "Q202866", "Q1259759", "Q526877", "Q117467246", "Q21198342", "Q1667921", "Q4167410")),
    ("政治・社会", Q("Q40231", "Q7278", "Q327333", "Q2659904", "Q11204", "Q1752346", "Q35798", "Q3624078", "Q20746389",
                  "Q4164871", "Q7188")),
    ("経済・テック", Q("Q4830453", "Q783794", "Q891723", "Q6881511", "Q13479982", "Q7397", "Q9135", "Q35127",
                   "Q14296", "Q166142", "Q19967801", "Q1058914", "Q3220391", "Q22811662", "Q1331793")),
    ("歴史・文化", Q("Q178561", "Q198", "Q188055", "Q645883", "Q571", "Q7725634", "Q3305213", "Q839954", "Q570116",
                  "Q47461344", "Q1371849", "Q8432", "Q11032")),
]
KEYWORDS = [  # (ジャンル, 日本語のキーワード, 英語のキーワード（単語として一致）)
    ("事件・事故", r"火災|火事|事故|逮捕|容疑|殺害|殺人|地震|津波|台風|大雨|大雪|寒波|洪水|停電|墜落|爆発|行方不明",
     r"shooting|shot|killed|crash|arrested?|murder|wildfire|earthquake|tornado|hurricane|storms?|flood(?:ing)?|blizzard"),
    ("スポーツ", r"試合|選手|監督|野球|サッカー|リーグ|五輪|オリンピック|優勝|移籍|ドラフト|マラソン|駅伝|大相撲",
     r"NFL|NBA|MLB|NHL|NCAA|UFC|vs|match|season|coach|player|championship|playoffs?|bowl|racing|cup|marathon|game"),
    ("エンタメ", r"映画|ドラマ|俳優|女優|歌手|アイドル|番組|アニメ|ライブ|紅白|芸人|結婚|主演",
     r"film|movie|series|album|song|singer|actor|actress|music|musician|netflix|hulu|disney|awards?|globes?|grammys?|oscars?|concert|tour|trailer"),
    ("政治・社会", r"首相|議会|議員|選挙|政府|大臣|知事|国会|政策|委員会|自民|立憲|裁判|判決",
     r"senate|election|president|congress|governor|court|vote|democrats?|republicans?|trump"),
    ("経済・テック", r"株価|株|円安|円高|為替|決算|仮想通貨|ビットコイン|iPhone|アップル|生成AI|ChatGPT",
     r"AI|stocks?|market|earnings|crypto|bitcoin|apple|google|tesla|nvidia|openai|binance|iphone"),
    ("国際", r"ドイツ|アメリカ|米国|中国|韓国|ロシア|ウクライナ|イスラエル|北朝鮮|英国|イギリス|フランス|大統領|欧州|ガザ|台湾", r""),
]


def wd_entities(qids):
    out = {}
    qids = [q for q in dict.fromkeys(qids) if q]
    for i in range(0, len(qids), 50):
        ids = "|".join(qids[i:i + 50])
        j = get_json(f"https://www.wikidata.org/w/api.php?action=wbgetentities&ids={ids}&props=claims&format=json")
        out.update(j.get("entities", {}))
    return out


def claim_ids(ent, prop):
    res = []
    for c in ent.get("claims", {}).get(prop, []):
        v = c.get("mainsnak", {}).get("datavalue", {}).get("value")
        if isinstance(v, dict) and "id" in v:
            res.append(v["id"])
    return res


def claim_year(ent, prop):
    for c in ent.get("claims", {}).get(prop, []):
        v = c.get("mainsnak", {}).get("datavalue", {}).get("value")
        if isinstance(v, dict) and "time" in v:
            m = re.match(r"([+-]\d+)-", v["time"])
            if m:
                return int(m.group(1))
    return None


def genre_from_entity(ent):
    if not ent:
        return None
    kinds = set(claim_ids(ent, "P31"))
    foreign = lambda: bool(set(claim_ids(ent, "P27") + claim_ids(ent, "P17")) - {"Q17"})  # noqa: E731
    if "Q5" in kinds:  # 人物
        died = claim_year(ent, "P570")
        if died and died < 1950:
            return "歴史・文化"
        if claim_ids(ent, "P641"):
            return "スポーツ"
        occ = set(claim_ids(ent, "P106"))
        for g, ids in OCC:
            if occ & ids:
                if g == "政治・社会" and foreign():
                    return "国際"
                return g
        return None
    for g, ids in KIND:
        if kinds & ids:
            if g == "政治・社会" and foreign():
                return "国際"
            return g
    return None


def genre_from_keywords(texts):
    blob = " ".join(texts)
    best, score = None, 0
    for g, ja, en in KEYWORDS:
        n = len(re.findall(ja, blob))
        if en:
            n += len(re.findall(rf"\b(?:{en})\b", blob, flags=re.I))
        if n > score:
            best, score = g, n
    return best


def qids_for_titles(lang, titles):
    res = {}
    for i in range(0, len(titles), 40):
        chunk = titles[i:i + 40]
        q = up.urlencode({"action": "query", "prop": "pageprops", "ppprop": "wikibase_item", "redirects": 1,
                          "format": "json", "titles": "|".join(t.replace("_", " ") for t in chunk)})
        j = get_json(f"https://{lang}.wikipedia.org/w/api.php?{q}")
        qy = j.get("query", {})
        back = {}
        for n in qy.get("normalized", []) + qy.get("redirects", []):
            back[n["to"]] = back.get(n["from"], n["from"])
        for p in qy.get("pages", {}).values():
            title = p.get("title", "")
            orig = back.get(title, title)
            orig = back.get(orig, orig)
            res[orig.replace(" ", "_")] = p.get("pageprops", {}).get("wikibase_item")
            res[orig] = res[orig.replace(" ", "_")]
    return res


def qid_for_search(lang, term):
    q = up.urlencode({"action": "query", "list": "search", "srsearch": term, "srlimit": 1, "format": "json"})
    j = get_json(f"https://{lang}.wikipedia.org/w/api.php?{q}")
    hits = j.get("query", {}).get("search", [])
    if not hits:
        return None
    return qids_for_titles(lang, [hits[0]["title"]]).get(hits[0]["title"])


def classify(sections):
    overrides = json.loads((HERE / "genre_overrides.json").read_text(encoding="utf-8"))
    need = {}  # (src, idx) -> qid
    for src, sec in sections.items():
        lang = "ja" if src in ("google_jp", "wiki_ja", "x_jp", "greg_ja", "bsky_ja") else "en"
        todo = [it for it in sec["items"] if it["term"].replace("_", " ") not in overrides]
        try:
            if src.startswith("wiki"):
                m = qids_for_titles(lang, [it["term"] for it in todo])
                for it in todo:
                    it["_qid"] = m.get(it["term"])
            else:
                for it in todo:
                    it["_qid"] = qid_for_search(lang, it["term"].lstrip("#＃"))
                    time.sleep(0.2)
        except Exception as e:  # noqa: BLE001
            print(f"  qid lookup failed for {src}: {e}", file=sys.stderr)
    allq = [it.get("_qid") for sec in sections.values() for it in sec["items"]]
    try:
        ents = wd_entities(allq)
    except Exception as e:  # noqa: BLE001
        print(f"  wikidata failed: {e}", file=sys.stderr)
        ents = {}
    for src, sec in sections.items():
        for it in sec["items"]:
            name = it["term"].replace("_", " ")
            g = overrides.get(name)
            if not g:
                g = genre_from_entity(ents.get(it.get("_qid") or "", {}))
            if not g:
                g = genre_from_keywords([name] + it.get("news", []))
            it["genre"] = g if g in GENRES else "その他"
            it.pop("_qid", None)


# ---------------------------------------------------------------- build
GENRE_EN = {"エンタメ": "Entertainment", "スポーツ": "Sports", "政治・社会": "Politics", "事件・事故": "Crime & Accidents",
            "経済・テック": "Business & Tech", "国際": "World", "歴史・文化": "History & Culture", "その他": "Other"}


def main():
    prev = {}
    pfile = OUT_DIR / "data.json"
    if pfile.exists():
        prev = json.loads(pfile.read_text(encoding="utf-8"))
    psec = prev.get("sections", {})

    sections, ok = {}, []
    fetchers = {
        "google_jp": lambda: (None, google_trends("JP")),
        "google_us": lambda: (None, google_trends("US")),
        "wiki_ja": lambda: wiki_top("ja.wikipedia"),
        "wiki_en": lambda: wiki_top("en.wikipedia"),
        "bsky": lambda: (None, bsky_trends()),
    }
    # X は有料（1回 $0.01）なので、前回から X_INTERVAL_MIN 分（既定180分）たったときだけ取る
    import os
    x_every = int(os.environ.get("X_INTERVAL_MIN", "180") or 180)
    x_last = prev.get("xFetchedAt")
    x_due = bool(os.environ.get("X_BEARER_TOKEN")) and (
        not x_last or (dt.datetime.now(JST) - dt.datetime.fromisoformat(x_last)).total_seconds() >= x_every * 60 - 120)
    if x_due:
        fetchers["x_jp"] = lambda: (None, x_trends())
    elif "x_jp" in psec:
        sections["x_jp"] = psec["x_jp"]
    for src, fn in fetchers.items():
        try:
            d, items = fn()
            sections[src] = {"date": d.isoformat() if d else None, "items": items}
            ok.append(src)
        except Exception as e:  # noqa: BLE001
            print(f"!! {src} failed: {e}", file=sys.stderr)
            if src in psec:
                sections[src] = psec[src]
    if not ok:
        print("all sources failed; keeping previous page", file=sys.stderr)
        return 1
    # 日本語版の Bluesky：日本語の投稿から独自に集計する。取れないときは前回の結果（6時間以内）を使い、
    # それも無ければページ側は公式（世界）のトレンドを表示する
    bja_base = prev.get("bskyJaBase") or {}
    try:
        sys.path.insert(0, str(HERE))
        import bsky_ja
        items, bja_base, info = bsky_ja.trends(bja_base)
        if len(items) < 3:
            raise RuntimeError(f"only {len(items)} terms")
        sections["bsky_ja"] = {"date": None, "items": items, "info": info, "at": dt.datetime.now(JST).isoformat(timespec="minutes")}
        ok.append("bsky_ja")
        print("bsky_ja:", info, [(it["term"], it["value"], it["ratio"]) for it in items])
    except Exception as e:  # noqa: BLE001
        print(f"!! bsky_ja failed: {type(e).__name__}: {e}", file=sys.stderr)
        old = psec.get("bsky_ja")
        if old and (dt.datetime.now(JST) - dt.datetime.fromisoformat(old["at"])).total_seconds() < 6 * 3600:
            sections["bsky_ja"] = old
    # Google 急上昇：その語を最初に見た時刻を覚えておき、3時間以内なら「NEW」を付ける
    nowj = dt.datetime.now(JST)
    pseen = prev.get("gSeen")
    gseen = {}
    for src in ("google_jp", "google_us"):
        for it in sections.get(src, {}).get("items", []):
            key = f"{src}\t{it['term']}"
            first = (pseen or {}).get(key) or (nowj - dt.timedelta(days=1 if pseen is None else 0)).isoformat(timespec="minutes")
            gseen[key] = first
            it.pop("new", None)
            if (nowj - dt.datetime.fromisoformat(first)).total_seconds() < 3 * 3600:
                it["new"] = True
    fresh = {k: v for k, v in sections.items() if k in ok and k != "bsky"}  # Bluesky は公式カテゴリを使う
    classify(fresh)

    # 地域別の Google 急上昇。ジャンルは同じ語の判定結果・キャッシュを使い、新しい語だけ判定する
    today = dt.date.today().isoformat()
    cache = {k: v for k, v in prev.get("genreCache", {}).items() if v[1] >= (dt.date.today() - dt.timedelta(days=14)).isoformat()}
    for src, sec in fresh.items():
        lang = "ja" if src in ("google_jp", "wiki_ja", "x_jp", "bsky_ja") else "en"
        for it in sec["items"]:
            cache[f"{lang}\t{it['term']}"] = [it.get("genre", "その他"), today]
    pregions = prev.get("regions", {})
    codes = [c for c, _ in REGIONS_JA + REGIONS_EN if c not in ("JP", "US")]

    def fetch_region(code):
        try:
            return code, google_trends(code)
        except Exception as e:  # noqa: BLE001
            print(f"!! region {code} failed: {e}", file=sys.stderr)
            return code, None
    with ThreadPoolExecutor(8) as ex:
        got = dict(ex.map(fetch_region, codes))
    regions, todo = {}, {"greg_ja": {"items": []}, "greg_en": {"items": []}}
    for code, items in got.items():
        if items is None:
            if code in pregions:
                regions[code] = pregions[code]
            continue
        lang = "ja" if code.startswith("JP") else "en"
        for it in items:
            hit = cache.get(f"{lang}\t{it['term']}")
            if hit:
                it["genre"] = hit[0]
            else:
                todo[f"greg_{lang}"]["items"].append(it)
        regions[code] = items
    for k in list(todo):  # 同じ語が複数の地域に出たら1回だけ判定
        seen = {}
        for it in todo[k]["items"]:
            seen.setdefault(it["term"], it)
        todo[k]["items"] = list(seen.values())
    if any(v["items"] for v in todo.values()):
        classify({k: v for k, v in todo.items() if v["items"]})
        for k, v in todo.items():
            for it in v["items"]:
                cache[f"{k[5:]}\t{it['term']}"] = [it["genre"], today]
        for code, items in regions.items():
            lang = "ja" if code.startswith("JP") else "en"
            for it in items:
                it.setdefault("genre", cache.get(f"{lang}\t{it['term']}", ["その他"])[0])
    for items in regions.values():
        for it in items:
            it.pop("news", None)
    if len(cache) > 4000:
        cache = dict(sorted(cache.items(), key=lambda kv: kv[1][1])[-4000:])
    for sec in sections.values():  # ニュース見出しは分類にだけ使い、保存・公開しない
        for it in sec["items"]:
            it.pop("news", None)

    try:
        daily = wiki_daily("ja.wikipedia")
    except Exception as e:  # noqa: BLE001
        print(f"!! daily failed: {e}", file=sys.stderr)
        daily = prev.get("daily", [])
    try:
        daily_en = wiki_daily("en.wikipedia")
    except Exception as e:  # noqa: BLE001
        print(f"!! daily_en failed: {e}", file=sys.stderr)
        daily_en = prev.get("dailyEn", [])

    now = dt.datetime.now(JST)
    hist = prev.get("bskyHist", [])
    if "bsky" in ok:  # Bluesky トレンドの投稿数を24時間ぶん記録
        hist.append({"t": now.isoformat(timespec="minutes"), "v": {it["term"]: it["value"] for it in sections["bsky"]["items"]}})
        hist = hist[-100:]
    hist_ja = prev.get("bskyHistJa", [])
    if "bsky_ja" in ok:
        hist_ja.append({"t": now.isoformat(timespec="minutes"), "v": {it["term"]: it["value"] for it in sections["bsky_ja"]["items"]}})
        hist_ja = hist_ja[-100:]
    data = {"updated": now.isoformat(timespec="minutes"), "sections": sections, "daily": daily, "dailyEn": daily_en, "bskyHist": hist, "bskyHistJa": hist_ja, "bskyJaBase": bja_base, "regions": regions, "genreCache": cache,
    data = {"updated": now.isoformat(timespec="minutes"), "sections": sections, "daily": daily, "dailyEn": daily_en, "bskyHist": hist, "regions": regions, "genreCache": cache,
            "gSeen": gseen,
            "xFetchedAt": now.isoformat(timespec="minutes") if "x_jp" in ok else prev.get("xFetchedAt")}
    pfile.parent.mkdir(parents=True, exist_ok=True)

    def mkrows(src, items):
        out = []
        for i, it in enumerate(items, 1):
            term = it["term"]
            if src.startswith("wiki"):
                host = "ja" if src == "wiki_ja" else "en"
                link = f"https://{host}.wikipedia.org/wiki/" + up.quote(term)
            elif src in ("bsky", "x_jp"):
                link = it.get("link", "https://bsky.app/")
            else:
                link = "https://www.google.com/search?q=" + up.quote(term)
            extra = {k: it[k] for k in ("status", "prev", "new") if it.get(k)}
            if src in ("bsky", "x_jp"):  # Google・Wikipedia のリンクはページ側で語から作る（データを軽くする）
                extra["link"] = link
            if src.startswith("google"):  # 「2000+」のような表記は Google だけが使う
                extra["valueLabel"] = it["valueLabel"]
            out.append({**extra, "src": src, "rank": i, "term": term.replace("_", " "), "value": it["value"],
                        "genre": it.get("genre", "その他")})
        return out

    rows = []
    for src in ("google_jp", "google_us", "wiki_ja", "wiki_en", "bsky", "x_jp"):
        if sections.get(src):
            rows += mkrows(src, sections[src]["items"])

    def reg_rows(region_list, gsrc, en=False):
        out = {}
        for code, _ in region_list:
            items = sections.get(gsrc, {}).get("items") if code in ("JP", "US") else regions.get(code)
            if items:
                rs = mkrows(gsrc, items)
                if en:
                    rs = [{**r, "genre": GENRE_EN.get(r["genre"], "Other")} for r in rs]
                out[code] = rs
        return out

    def note(src, en=False):
        d = sections.get(src, {}).get("date")
        if not d:
            return "Views" if en else "閲覧数"
        y, m, dd = d.split("-")
        return f"Views on {MON_EN[int(m) - 1]} {int(dd)}" if en else f"{int(m)}月{int(dd)}日の閲覧数"

    js = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")  # noqa: E731

    # Bluesky の推移は {t:[時刻], s:{語:[値…]}} に詰める（語を毎回くり返さない）。最近出ていない語は載せない
    def pack(h):
        recent = {k for p in h[-12:] for k in p["v"]}
        return {"t": [p["t"] for p in h], "s": {k: [p["v"].get(k) for p in h] for k in sorted(recent)}}

    i18n = json.loads((HERE / "i18n.json").read_text(encoding="utf-8"))
    template = (HERE / "template.html").read_text(encoding="utf-8")
    xat = data.get("xFetchedAt")
    et = now.astimezone(US_ET)
    en = lambda g: GENRE_EN.get(g, "Other")  # noqa: E731
    # 日本語版 /trends/ は日本のデータだけ、英語版 /en/trends/ はアメリカ・英語圏のデータだけ（ジャンル名も英語）
    langs = [
        ("ja", OUT_DIR, JA_SRCS, REGIONS_JA, daily, lambda g: g,
         {"asof": now.strftime("%Y年%-m月%-d日 %H:%M（日本時間）"), "ts": int(now.timestamp() * 1000), "wikiNote": note("wiki_ja"),
          "xAt": dt.datetime.fromisoformat(xat).strftime("%-m月%-d日 %H:%M") if xat else None},
         {"gsrc": "google_jp", "wsrc": "wiki_ja", "rdef": "JP", "regKey": "trendRegion", "k3": "google"}),
        ("en", OUT_DIR_EN, EN_SRCS, REGIONS_EN, daily_en, en,
         {"asof": f"{MON_EN[et.month - 1]} {et.day}, {et.year}, {et.strftime('%-I:%M %p')} ET", "ts": int(now.timestamp() * 1000), "wikiNote": note("wiki_en", True)},
         {"gsrc": "google_us", "wsrc": "wiki_en", "rdef": "US", "regKey": "trendRegionEn", "k3": "bsky"}),
    ]
    pages = []
    for lang, out_dir, srcs, region_list, dly, tr, meta, cfg in langs:
        lrows = [{**r, "genre": tr(r["genre"])} for r in rows if r["src"] in srcs]
        bh, cfg["bskyLive"] = pack(hist), True
        bja = sections.get("bsky_ja")
        if lang == "ja" and bja:  # 日本語版は独自集計に差し替える（ページ側の毎分の再取得はしない）
            lrows = [r for r in lrows if r["src"] != "bsky"] + mkrows("bsky", bja["items"])
            bh, cfg["bskyLive"] = pack(hist_ja), False
            meta["bskyCap"] = i18n[lang]["bsky_cap_local"].replace("{min}", str(bja["info"]["recentMin"]))
            meta["bskyAt"] = dt.datetime.fromisoformat(bja["at"]).strftime("%H:%M")
        reg = reg_rows(region_list, cfg["gsrc"], lang == "en")
        cfg = {"lang": lang, **cfg, "genres": [tr(g) for g in GENRES], "bcat": {k: tr(v) for k, v in BSKY_GENRE.items()}}
        html = template
        for k, v in i18n[lang].items():
            html = html.replace("{{" + k + "}}", v)
        for k, v in (("__CFG__", cfg), ("__DATA__", lrows), ("__DAILY__", dly), ("__META__", meta), ("__BH__", bh),
                     ("__REGN__", [r for r in region_list if r[0] in reg])):
            html = html.replace(k, js(v))
        html = html.replace("__ISO__", now.isoformat(timespec="seconds"))
        left = re.findall(r"\{\{\w+\}\}|__[A-Z]+__", html)
        if left:
            raise RuntimeError(f"template placeholders left in {lang}: {left}")
        pages.append((out_dir, html, {"rows": lrows, "daily": dly, "meta": meta, "bh": bh}, reg))

    # ページ本文が変わらないときは更新時刻だけのコミットを作らない
    old = prev.get("sections")
    if (old == sections and prev.get("daily") == daily and prev.get("dailyEn") == daily_en and prev.get("regions") == regions and "bsky" not in ok
            and all((d / "regions.json").exists() for d, *_ in pages)):
        print("no data change")
        return 0
    pfile.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))  # noqa: E731
    for d, html, live, reg in pages:
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(html, encoding="utf-8")
        (d / "live.json").write_text(dump({**live, "asof": live["meta"]["asof"]}), encoding="utf-8")
        (d / "regions.json").write_text(dump({"asof": live["meta"]["asof"], "reg": reg}), encoding="utf-8")
    print(f"built: {len(rows)} rows, sources ok={ok}")
    for src in ("wiki_ja", "wiki_en"):  # 順位の上下が取れているかをログで確かめられるように
        print(f"  {src} moves:", [(it["term"], it.get("prev"), it.get("new")) for it in sections.get(src, {}).get("items", [])[:6]])
    return 0


if __name__ == "__main__":
    sys.exit(main())
