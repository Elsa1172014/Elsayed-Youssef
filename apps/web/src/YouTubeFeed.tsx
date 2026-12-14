import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, type YtVideo } from "./api";
import { isHandleLink, parseYouTube, type YtItem } from "./youtube";

const FALLBACK_CATS = [
  { id: "home", label: "الرئيسية" }, { id: "live", label: "بث مباشر" }, { id: "news", label: "أخبار" }, { id: "sports", label: "رياضة" },
  { id: "series", label: "مسلسلات وأفلام" }, { id: "kids", label: "أطفال" }, { id: "quran", label: "قرآن" }, { id: "music", label: "أناشيد وموسيقى" },
  { id: "science", label: "علوم ومعرفة" }, { id: "cooking", label: "طبخ" },
];

/** YouTube beside the fixed screen: categories and search on top, videos scrolling up and down, one tap plays in the screen. */
export function YouTubeFeed({ lang, activeId, onPlay, onFirst }: {
  lang: "ar" | "en"; activeId: string; onPlay: (item: YtItem) => void; onFirst?: (item: YtItem) => void;
}) {
  const L = (a: string, e: string) => (lang === "ar" ? a : e);
  const [cats, setCats] = useState(FALLBACK_CATS);
  const [cat, setCat] = useState("home");
  const [query, setQuery] = useState("");
  const [shownQuery, setShownQuery] = useState("");
  const [videos, setVideos] = useState<YtVideo[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  const firstDone = useRef(false);
  const asItem = (v: YtVideo): YtItem => ({ kind: "video", id: v.id, title: v.title });

  const show = (list: YtVideo[]) => {
    setVideos(list);
    listRef.current?.scrollTo({ top: 0 });
    if (!firstDone.current && list[0] && onFirst) { firstDone.current = true; onFirst(asItem(list[0])); }
  };

  useEffect(() => {
    if (shownQuery) return;
    let stop = false;
    setBusy(true); setError("");
    api.ytFeed(cat).then((r) => {
      if (stop) return;
      if (r.categories?.length) setCats(r.categories);
      show(r.videos);
      if (!r.videos.length) setError(L("تعذّر جلب المقاطع الآن. جرّب قسمًا آخر أو ابحث.", "Couldn't load videos right now. Try another section or search."));
    }).catch(() => { if (!stop) setError(L("تعذّر الاتصال بيوتيوب الآن.", "Couldn't reach YouTube right now.")); })
      .finally(() => { if (!stop) setBusy(false); });
    return () => { stop = true; };
  }, [cat, shownQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const link = parseYouTube(q);
    if (link) { setQuery(""); onPlay(link); return; }
    if (isHandleLink(q)) { setError(L("رابط القناة بالاسم لا يعمل هنا؛ ابحث باسمها بدلًا من ذلك.", "Channel @name links can't play here; search for its name instead.")); return; }
    setBusy(true); setError(""); setShownQuery(q);
    api.ytSearch(q).then((r) => { show(r.videos); if (!r.videos.length) setError(L("لا نتائج لهذا البحث.", "No results for this search.")); })
      .catch(() => setError(L("تعذّر البحث الآن.", "Search failed right now.")))
      .finally(() => setBusy(false));
  };

  return (
    <section className="ytf" aria-label="YouTube">
      <div className="ytf-top">
        <h2><span className="yt-logo" aria-hidden="true">▶</span> YouTube</h2>
        <form className="ytf-search" onSubmit={submit} role="search">
          <input dir="auto" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={L("ابحث في يوتيوب أو ألصق رابطًا", "Search YouTube or paste a link")} aria-label={L("بحث يوتيوب", "YouTube search")} />
          <button className="primary" type="submit" disabled={!query.trim()}>{L("بحث", "Search")}</button>
        </form>
        <div className="ytf-cats" role="tablist">
          {cats.map((c) => (
            <button key={c.id} role="tab" aria-selected={!shownQuery && c.id === cat} onClick={() => { setShownQuery(""); setQuery(""); setCat(c.id); }}>{c.label}</button>
          ))}
        </div>
        {shownQuery && <p className="ytf-q">{L("نتائج:", "Results:")} <strong dir="auto">{shownQuery}</strong> <button className="ghost small" onClick={() => { setShownQuery(""); setQuery(""); }}>{L("رجوع", "Back")}</button></p>}
      </div>
      {error && <p className="yt-error" role="alert">{error}</p>}
      <ul className={`ytf-list${busy ? " busy" : ""}`} ref={listRef}>
        {videos.map((v) => (
          <li key={v.id}>
            <button className={`ytf-card${v.id === activeId ? " active" : ""}`} aria-pressed={v.id === activeId} onClick={() => onPlay(asItem(v))}>
              <span className="ytf-thumb">
                <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" />
                {v.live ? <i className="live">{L("مباشر", "LIVE")}</i> : v.duration ? <i>{v.duration}</i> : null}
              </span>
              <span className="ytf-text">
                <strong dir="auto">{v.title}</strong>
                <small dir="auto">{v.channel}</small>
                {(v.views || v.published) && <small dir="auto">{[v.views, v.published].filter(Boolean).join(" · ")}</small>}
              </span>
            </button>
          </li>
        ))}
        {busy && !videos.length && Array.from({ length: 6 }, (_, i) => <li key={`s${i}`} className="ytf-skel" aria-hidden="true" />)}
      </ul>
    </section>
  );
}
