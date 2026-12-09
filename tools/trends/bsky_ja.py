"""Bluesky の日本語の投稿から「いま伸びている言葉」を独自に集計する。

Bluesky 公式のトレンド (getTrends) は国・言語で分かれていないため、公開ストリーム Jetstream を
さかのぼって読み、日本語の投稿だけを数える。
- 数えるのは「その言葉を書いた人数」（同じ人の連投や bot で膨らまないように）
- 言葉は ハッシュタグ／漢字・カタカナの連なり／英数字の単語（ひらがなだけの語は捨てる）
- 直近1時間の出現率を、きのうの同じ時間帯・半日前・6時間前、および前回までの移動平均と比べ、
  ふだんより多い順に並べる（いつも多い語や、毎日その時間に多い語は上がってこない）
- 返信、成人向けラベルつきの投稿は数えない
websockets パッケージが必要（無い・つながらないときは例外を投げ、呼び出し側が公式トレンドに戻す）。
"""
import datetime as dt
import json
import math
import re
import time
import unicodedata
import urllib.parse as up
from collections import Counter, defaultdict

RECENT_MIN = 60                 # 直近この分数の投稿を数える
REF_AGO_MIN = (24 * 60, 12 * 60, 6 * 60)  # 比べる相手：きのうの同じ時間帯、半日前、6時間前
REF_MIN = 40                    # 比べる相手として読む長さ（分）
TOP_N = 15
WARMUP_RUNS = 10    # 比べる相手が1つも読めないとき、base がこの回数たまっていれば base だけで判定する
ALPHA = 0.15        # base（ふだんの出現率）の移動平均の重み
BASE_MAX = 2500
Q = "collections=app.bsky.feed.post&kinds=commit&cursor={cur}"
ENDPOINTS = [
    ("wss://jetstream.us-east.bsky.network/xrpc/network.bsky.jetstream.subscribeEvents?" + Q, ["xrpc.v1.json"]),
    ("wss://jetstream.us-west.bsky.network/xrpc/network.bsky.jetstream.subscribeEvents?" + Q, ["xrpc.v1.json"]),
    ("wss://jetstream2.us-east.bsky.network/subscribe?wantedCollections=app.bsky.feed.post&cursor={cur}", None),
]

STOP = set("""
今日 明日 昨日 今年 来年 去年 今週 来週 先週 今月 来月 先月 毎日 毎週 最近 時間 自分 本当 一緒 大丈夫 仕事 写真 動画 配信
予定 普通 無理 最高 最後 最初 以上 以下 今回 次回 前回 一番 気持 感謝 素敵 元気 天気 無料 情報 更新 投稿 開始 終了 紹介
記事 日記 本日 午前 午後 今夜 今朝 今晩 昨夜 昨晩 明朝 日本 日本語 世界 個人 自体 結局 意味 理由 問題 必要 可能 簡単 大変
全部 全然 一部 一度 一回 一人 二人 三人 何度 何回 何人 以外 以前 以降 今後 最終 最新 一日 半分 出来 大事 大切 大好 完全
絶対 多分 結構 相当 確認 説明 連絡 参加 開催 予約 販売 発売 公開 発表 開発 利用 使用 対応 関係 場合 状態 状況 感想 内容
ブルースカイ フォロー フォロワー リプ リプライ ポスト ツイート コメント ブログ ニュース イラスト リンク サイト アカウント
タイムライン スレッド フィード ハッシュタグ メッセージ スタート オープン イベント メンバー チェック サービス
bluesky bsky app social the and for you with this that from have not are was but all can new now out one get just like
amp nbsp https http www com net org jpg png gif youtube youtu twitter via live blog post news note info
""".split())
# 広告つきのページに載せないための最低限の除外（成人向けの語）
NG = re.compile(r"エロ|えろ|アダルト|セックス|おっぱい|ちんこ|まんこ|巨乳|爆乳|風俗|裏垢|オナ|パパ活|ママ活|無修正|同人ａｖ|\bav\b|nsfw|r18|r-18|porn|sex|hentai|nude", re.I)
ADULT_LABELS = {"porn", "sexual", "nudity", "graphic-media", "!hide", "!warn"}
URL_RE = re.compile(r"https?://\S+|\b[\w.\-]+\.(?:com|jp|net|org|app|social|io|co)\b\S*|@[\w.\-]+")
TAG_RE = re.compile(r"#([0-9A-Za-z_一-龥々ぁ-んァ-ヴー]{2,30})")
RUN_RE = re.compile(r"[一-龥々〆ァ-ヴー]{2,}")
KATA_RE = re.compile(r"[ァ-ヴー]+")
LATIN_RE = re.compile(r"[A-Za-z][A-Za-z0-9]{2,19}")
KANA_RE = re.compile(r"[ぁ-んァ-ヴ]")


def terms_of(text, tags=()):
    """1つの投稿から、数える言葉を {キー: 表記} で返す。"""
    text = unicodedata.normalize("NFKC", text)
    out = {}
    for t in list(tags) + TAG_RE.findall(text):
        t = unicodedata.normalize("NFKC", str(t)).strip("#")
        k = t.casefold()
        if 2 <= len(k) <= 30 and not k.isdigit() and k not in STOP:
            out[k] = "#" + t
    body = TAG_RE.sub(" ", URL_RE.sub(" ", text))
    for r in RUN_RE.findall(body):
        r = r.strip("ー")
        if not 2 <= len(r) <= 14 or (len(r) < 3 and KATA_RE.fullmatch(r)) or r in STOP:
            continue
        out.setdefault(r, r)
    for w in LATIN_RE.findall(body):
        k = w.casefold()
        if k not in STOP:
            out.setdefault(k, w)
    return {k: s for k, s in out.items() if not NG.search(k)}


def _time(ev):
    if "time_us" in ev:
        return ev["time_us"] / 1e6
    s = re.sub(r"(\.\d{6})\d+", r"\1", str(ev.get("time") or "")).replace("Z", "+00:00")
    return dt.datetime.fromisoformat(s).timestamp()


def parse(msg):
    """Jetstream の1通を (時刻, 投稿者, record) に。新旧どちらの形でも読む。投稿の作成以外は None。"""
    if isinstance(msg, bytes):
        msg = msg.decode("utf-8", "replace")
    j = json.loads(msg)
    ev = j.get("payload") or j
    c = ev.get("commit") or ev
    if c.get("collection") != "app.bsky.feed.post" or c.get("operation") != "create":
        return None
    return _time(ev), ev.get("did"), c.get("record") or {}


def wanted(rec):
    """日本語の、返信でない、成人向けラベルのない投稿だけ。"""
    if rec.get("reply") or not any(str(x).lower().startswith("ja") for x in rec.get("langs") or []):
        return False
    labels = {v.get("val") for v in (rec.get("labels") or {}).get("values") or [] if isinstance(v, dict)}
    return not (labels & ADULT_LABELS) and bool(KANA_RE.search(rec.get("text") or ""))


def tags_of(rec):
    tags = list(rec.get("tags") or [])
    for f in rec.get("facets") or []:
        for feat in f.get("features") or []:
            if str(feat.get("$type", "")).endswith("#tag") and feat.get("tag"):
                tags.append(feat["tag"])
    return tags


def collect(ago_min, dur_min, budget):
    """Jetstream を ago_min 分前から dur_min 分ぶん読み、日本語の投稿を [(時刻, 投稿者, 本文, タグ)] で返す。"""
    from websockets.sync.client import connect
    err = None
    for url, sub in ENDPOINTS:
        t0 = time.time()
        start = t0 - ago_min * 60
        end = min(start + dur_min * 60, t0 - 3)
        posts, first, last, seen = [], None, None, 0
        try:
            kw = {"subprotocols": sub} if sub else {}
            with connect(url.format(cur=int(start * 1e6)), open_timeout=20, max_size=2 ** 22, **kw) as ws:
                while time.time() - t0 < budget:
                    p = parse(ws.recv(timeout=15))
                    if not p:
                        continue
                    t, did, rec = p
                    seen += 1
                    first, last = first or t, t
                    if t >= end:
                        break
                    if wanted(rec):
                        posts.append((t, did, rec.get("text") or "", tags_of(rec)))
        except Exception as e:  # noqa: BLE001
            err = e
            print(f"  jetstream {url.split('/')[2]}: {type(e).__name__}: {e}")
        # カーソルが効かず「いま」から流れてきた場合（過去を読みたいのに新しい時刻が来た）は使わない
        if len(posts) >= 300 and first <= start + 120:
            print(f"  jetstream {url.split('/')[2]} -{ago_min}min: {seen} posts read, {len(posts)} japanese, {(last - first) / 60:.1f} min in {time.time() - t0:.0f}s")
            return posts, first, last
        err = err or RuntimeError(f"only {len(posts)} japanese posts ({seen} read), first event {((first or t0) - start) / 60:.0f} min after cursor")
    raise RuntimeError(f"jetstream -{ago_min}min failed: {err}")


def count(posts):
    """語ごとの「書いた人」の集合と表記を数える。"""
    who, surf = defaultdict(set), defaultdict(Counter)
    for _, did, text, tags in posts:
        for k, s in terms_of(text, tags).items():
            who[k].add(did)
            surf[k][s] += 1
    return who, surf


def analyze(recent, refs, base):
    """集計して (上位の言葉, 新しい base, 情報) を返す。
    recent = 直近の投稿、refs = 比べる相手（きのうの同じ時間帯など）の投稿のリスト、
    base = {"runs": 回数, "share": {語: 出現率×1e6}}（前回までの移動平均）"""
    posts, first, last = recent
    n = len(posts)
    if n < 500:
        raise RuntimeError(f"too few recent posts: {n}")
    who, surf = count(posts)
    ref_counts = [(len(p), {k: len(v) for k, v in count(p)[0].items()}) for p, _, _ in refs]
    runs, share = int(base.get("runs", 0)), base.get("share", {})
    if not ref_counts and runs < WARMUP_RUNS:
        raise RuntimeError("no reference window and no baseline yet")
    floor = 1.5 / n
    ref_n = sum(m for m, _ in ref_counts)  # 比べる相手はまとめて1つの母集団として扱う
    min_a = max(6, round(n * 0.00025))
    cands = []
    for k, dids in who.items():
        a = len(dids)
        if a < min_a:
            continue
        e = max(share.get(k, 0) / 1e6, floor, (sum(c.get(k, 0) for _, c in ref_counts) + 1) / (ref_n + 1) if ref_n else 0)
        exp = e * n
        cands.append((k, a, a / exp, (a - exp) / math.sqrt(exp + 1)))
    cands.sort(key=lambda c: -c[3])
    print(f"  bsky_ja: posts={n} refs={[m for m, _ in ref_counts]} min_authors={min_a} candidates={len(cands)} top=" + ", ".join(f"{k}:{x}/{r:.1f}" for k, x, r, _ in cands[:20]))
    picked = [c for c in cands if c[2] >= 3]   # ふだんの3倍以上
    if len(picked) < 8:                          # 少ない日は2倍以上まで広げる
        picked += [c for c in cands if 2 <= c[2] < 3][:8 - len(picked)]
    items, keys = [], []
    for k, a, ratio, _ in picked:
        # 「紅白」と「紅白歌合戦」のように片方がもう片方を含むときは、先に出た（より伸びている）ほうだけ残す
        if any((k in o or o in k) and not (k.isascii() and o.isascii() and k != o) for o in keys):
            continue
        # ほぼ同じ人たちが一緒に書いている語（「地震」と「震度」など）も、上のほうだけ残す
        if any(len(who[k] & who[o]) >= 0.6 * min(len(who[k]), len(who[o])) for o in keys):
            continue
        keys.append(k)
        name = surf[k].most_common(1)[0][0]
        link = ("https://bsky.app/hashtag/" + up.quote(name[1:])) if name.startswith("#") else "https://bsky.app/search?q=" + up.quote(name)
        items.append({"term": name, "value": a, "valueLabel": f"{a:,}", "news": [], "link": link,
                      "status": "hot" if ratio >= 5 else "", "ratio": round(ratio, 1)})
        if len(items) >= TOP_N:
            break
    # ふだんの出現率（移動平均）を更新
    now = {k: len(v) / n for k, v in who.items() if len(v) >= 3}
    nshare = {}
    for k in set(share) | set(now):
        v = (1 - ALPHA) * share.get(k, 0) + ALPHA * now.get(k, 0) * 1e6
        if v >= 3:
            nshare[k] = round(v)
    nshare = dict(sorted(nshare.items(), key=lambda kv: -kv[1])[:BASE_MAX])
    info = {"posts": n, "recentMin": round((last - first) / 60), "refs": len(ref_counts), "runs": runs + 1}
    return items, {"runs": runs + 1, "share": nshare}, info


def trends(base):
    recent = collect(RECENT_MIN, RECENT_MIN, 70)
    refs = []
    for ago in REF_AGO_MIN:  # きのうの同じ時間帯・半日前。読めなかった分は無しで続ける
        try:
            refs.append(collect(ago, REF_MIN, 35))
        except Exception as e:  # noqa: BLE001
            print(f"  {e}")
    return analyze(recent, refs, base or {})
