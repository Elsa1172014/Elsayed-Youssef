import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, persistToken, setBase, setOnUnauthorized, setToken, storedToken, type Channel, type NowNext, type Source, type Suggestion } from "./api";
import { t, type Lang } from "./i18n";
import { Player } from "./Player";
import { YouTubePanel, YtFrame } from "./YouTube";
import { NilesatPanel } from "./NilesatPanel";
import { forgetYtRecent, loadYtRecent, parseYouTube, pushYtRecent, ytKey, ytTitle, type YtItem } from "./youtube";
import { SportsView } from "./SportsView";
import { SportsNewsView } from "./SportsNewsView";
import { AiButton } from "./AiPanel";
import { CatalogView, GuideView, ManageView, PremiumView } from "./views";
import { SignIn } from "./SignIn";
import { WebSearchView } from "./WebSearchView";
import { HubView } from "./HubView";
import { GROUP_ORDER, groupCounts, groupsOf, type GroupId } from "./groups";
import { ChannelTools } from "./ChannelTools";
import { LEGAL_PLAYLISTS, collapseDuplicates, exactDuplicates, subGroupOf } from "./organize";
import { alternativesFor, clearRecent, loadFavs, loadRecent, pushRecent, saveFavs } from "./tools";
import { applyLang, initialLang } from "./lang";
import { ChannelCard, ChannelRow, Logo, Progress, Rail, progressOf, timeOf } from "./ChannelBrowser";
import { CleanupPanel } from "./CleanupPanel";

type Tab = "live" | "hub" | "web" | "youtube" | "news" | "guide" | "catalog" | "premium" | "manage";
type View = "grid" | "list";

const GROUP_ICON: Record<string, string> = { all: "📺", arabic: "🌙", europe: "🏰", movies: "🎬", series: "🎞️", entertainment: "🎭", news: "📰", sports: "⚽", kids: "🧸", music: "🎵", documentary: "🌍", religious: "🕌", other: "✳️" };
const TAB_ICON: Record<Tab, string> = { live: "📡", hub: "🎬", web: "🔎", youtube: "▶", news: "⚽", guide: "🗓", catalog: "🌐", premium: "💎", manage: "⚙" };
const PRIMARY: Tab[] = ["live", "hub", "guide", "catalog", "news"];
const MORE: Tab[] = ["web", "youtube", "premium", "manage"];
const BOTTOM: Tab[] = ["live", "hub", "guide", "news"];

// Packaged TV builds (Tizen/webOS) set VITE_API_BASE at build time; the web build uses the dev proxy / same origin.
setBase((import.meta.env.VITE_API_BASE as string | undefined) ?? "");

export function App() {
  const [signedIn, setSignedIn] = useState(() => {
    const t = storedToken();
    setToken(t);
    return !!t;
  });
  const [username, setUsername] = useState<string>("");
  const [lang, setLang] = useState<Lang>(initialLang);
  useEffect(() => applyLang(lang), [lang]);
  const [view, setView] = useState<View>(() => { try { return localStorage.getItem("receiver.view") === "grid" ? "grid" : "list"; } catch { return "list"; } });
  useEffect(() => { try { localStorage.setItem("receiver.view", view); } catch { /* ignore */ } }, [view]);
  const [menu, setMenu] = useState<"" | "more" | "user">("");
  const [cleanup, setCleanup] = useState(false);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const [clock, setClock] = useState(() => Date.now()); // refreshes the programme progress bars
  useEffect(() => { const id = setInterval(() => setClock(Date.now()), 30_000); return () => clearInterval(id); }, []);
  const [tab, setTab] = useState<Tab>("live");
  const [channels, setChannels] = useState<Channel[]>([]);
  const [nowNext, setNowNext] = useState<NowNext>({});
  const [selected, setSelected] = useState<Channel | null>(null);
  const [playNonce, setPlayNonce] = useState(0); // bumps to restart the player when the AI repair found a better source
  const [favs, setFavs] = useState<string[]>(loadFavs);
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const [failed, setFailed] = useState(false);
  const [numBuf, setNumBuf] = useState("");
  const [sub, setSub] = useState(""); // group inside the chosen activity
  const [dedupe, setDedupe] = useState(() => { try { return localStorage.getItem("receiver.dedupe") !== "0"; } catch { return true; } });
  const [bulkBusy, setBulkBusy] = useState("");
  // YouTube: a pasted link or a recent play shows in the same fixed stage; picking a channel ends it.
  const [yt, setYt] = useState<YtItem | null>(null);
  const [nilesat, setNilesat] = useState(false);
  const [ytOpen, setYtOpen] = useState(false);
  const [ytRecent, setYtRecent] = useState<YtItem[]>(loadYtRecent);
  const playChannel = useCallback((c: Channel) => { setYt(null); setSelected(c); setFailed(false); setPlayNonce((n) => n + 1); }, []);
  const playYt = useCallback((item: YtItem) => {
    setYt(item);
    setYtRecent(pushYtRecent(item));
    if (!item.title) void ytTitle(item).then((title) => {
      if (!title) return;
      const named = { ...item, title };
      setYt((cur) => (cur && ytKey(cur) === ytKey(item) ? named : cur));
      setYtRecent(pushYtRecent(named));
    });
  }, []);
  const toggleFav = useCallback((id: string) => setFavs((f) => { const n = f.includes(id) ? f.filter((x) => x !== id) : [id, ...f]; saveFavs(n); return n; }), []);
  const [query, setQuery] = useState("");
  const [showAudit, setShowAudit] = useState(false);
  const [health, setHealth] = useState<Record<string, { status: string; detail: string }>>({});
  const [healthBusy, setHealthBusy] = useState(false);
  const [healthProgress, setHealthProgress] = useState(0);
  const [group, setGroup] = useState<string>("all"); // a GroupId, or "src:<sourceId>" for one of the user's own sources
  const [sources, setSources] = useState<Source[]>([]);
  const [limit, setLimit] = useState(200);
  const [country, setCountry] = useState("");
  const [hits, setHits] = useState<string[] | null>(null);
  const [recs, setRecs] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [msg, setMsg] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [stats, setStats] = useState<{ channels: number; sources: number; catalog: number } | null>(null);
  const s = t(lang);

  const run = useCallback(async (fn: () => Promise<unknown>) => {
    try {
      setMsg("");
      await fn();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }, []);

  const signOut = useCallback(() => {
    setToken("");
    persistToken("");
    setSignedIn(false);
    setChannels([]);
    setLoaded(false);
    setStats(null);
    setSelected(null);
  }, []);
  useEffect(() => setOnUnauthorized(signOut), [signOut]);

  const refresh = useCallback(
    () => run(async () => {
      // The channel list is what matters: it is shown as soon as it arrives, and a failure of the optional extras
      // (guide, recommendations, suggestions) never blanks it. A failed reload also keeps the previous list.
      const extras = Promise.allSettled([api.nowNext(), api.recommendations(), api.suggestions()]);
      void api.stats().then(setStats).catch(() => undefined);
      void api.sources().then(setSources).catch(() => undefined);
      try {
        // Show the first pages immediately on a cold load; on a reload keep the current list until the new one is complete.
        setChannels(await api.channels((soFar) => setChannels((prev) => (prev.length ? prev : soFar))));
      } finally {
        setLoaded(true);
      }
      const [nn, r, sg] = await extras;
      if (nn.status === "fulfilled") setNowNext(nn.value);
      if (r.status === "fulfilled") setRecs(r.value.map((x) => x.id));
      if (sg.status === "fulfilled") setSuggestions(sg.value);
    }),
    [run],
  );
  useEffect(() => {
    if (!signedIn) return;
    void refresh();
    void api.me().then((m) => setUsername(m.username)).catch(() => undefined);
  }, [signedIn, refresh]);

  // Watch links from the Global IPTV MCP (…/?play=<channelId>): open that channel once the list has loaded, then clean the URL.
  const [playParam, setPlayParam] = useState(() => { try { return new URLSearchParams(location.search).get("play") ?? ""; } catch { return ""; } });
  useEffect(() => {
    if (!playParam || !channels.length) return;
    const c = channels.find((x) => x.id === playParam);
    if (c) { setTab("live"); playChannel(c); }
    setPlayParam("");
    try { history.replaceState(null, "", location.pathname); } catch { /* ignore */ }
  }, [playParam, channels, playChannel]);

  // Channels can be added from other tabs (catalog, premium, manage) or other devices: reload when opening Live/Guide/Manage.
  useEffect(() => {
    if (signedIn && (tab === "live" || tab === "guide" || tab === "manage")) void refresh();
  }, [tab, signedIn, refresh]);

  // Read-only audit: never deletes, hides, probes or modifies any stream.
  const audit = useMemo(() => {
    const byUrl = new Map<string, Channel[]>();
    const byName = new Map<string, Channel[]>();
    const invalid: Channel[] = [];
    for (const c of channels) {
      const url = (c.streamUrl ?? "").trim();
      const normalizedUrl = url.replace(/\/$/, "").toLowerCase();
      const normalizedName = (c.name ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
      if (normalizedUrl) byUrl.set(normalizedUrl, [...(byUrl.get(normalizedUrl) ?? []), c]);
      if (normalizedName) byName.set(normalizedName, [...(byName.get(normalizedName) ?? []), c]);
      if (!url || !/^(https?:\/\/|rtmps?:\/\/|rtsp:\/\/|udp:\/\/|rtp:\/\/)/i.test(url)) invalid.push(c);
    }
    const sameUrl = [...byUrl.values()].filter((g) => g.length > 1);
    const sameName = [...byName.values()].filter((g) => g.length > 1);
    return { sameUrl, sameName, invalid };
  }, [channels]);
  const downloadAudit = () => {
    const rows: string[][] = [["نوع الملاحظة", "اسم القناة", "معرف القناة", "المصدر", "رابط البث", "الحالة"]];
    const add = (kind: string, c: Channel, status: string) => rows.push([kind, c.name, c.id, c.sourceId ?? "", c.streamUrl ?? "", status]);
    audit.sameUrl.forEach((group) => group.forEach((c) => add("رابط مكرر", c, "لم يتم اختبار التشغيل")));
    audit.sameName.forEach((group) => group.forEach((c) => add("اسم مكرر", c, "قد تكون مصادر بث مختلفة")));
    audit.invalid.forEach((c) => add("رابط مفقود أو غير معروف البروتوكول", c, "يحتاج مراجعة يدوية"));
    const csv = "\uFEFF" + rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "smart-receiver-channel-audit.csv"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const checkChannelHealth = async () => {
    if (healthBusy) return;
    setHealthBusy(true);
    const results: Record<string, { status: string; detail: string }> = {};
    setHealthProgress(0);
    for (let i = 0; i < channels.length; i += 3) {
      await Promise.all(channels.slice(i, i + 3).map(async (c) => {
        try {
          const d = await api.diagnose(c.id);
          const why: Record<string, string> = { invalid_url: "رابط غير صالح", auth_required: "يتطلب تسجيل دخول", forbidden: "محظور أو انتهت صلاحية الرمز", geo_blocked: "محجوب جغرافيًا", gone: "الرابط غير موجود (404)", rate_limited: "طلبات كثيرة", server_error: "خطأ في خادم البث", timeout: "انتهت المهلة", network: "تعذّر الاتصال", not_media: "الرابط لا يحتوي بثًا", no_media_data: "البث بلا مقاطع", drm_protected: "محمي بـ DRM", codec_unsupported: "ترميز غير مدعوم في المتصفح", player_error: "خطأ في المشغّل" };
          const detail = `${why[d.cause] ?? d.cause}${d.httpStatus ? ` · HTTP ${d.httpStatus}` : ""}${d.latencyMs ? ` · ${d.latencyMs}ms` : ""}${d.accountProblem ? " · مشكلة في الاشتراك" : ""}`;
          const status = d.ok ? "تعمل" : d.accountProblem || ["invalid_url", "gone", "not_media", "no_media_data", "server_error", "network"].includes(d.cause) ? "فشل" : "غير مؤكدة";
          results[c.id] = { status, detail: detail.slice(0, 350) };
        } catch (e) { results[c.id] = { status: "غير مؤكدة", detail: (e as Error).message }; }
      }));
      setHealth({ ...results });
      setHealthProgress(Math.min(i + 3, channels.length));
    }
    setHealthBusy(false);
  };
  const okIds = useMemo(() => new Set(Object.entries(health).filter(([, v]) => v.status === "تعمل").map(([k]) => k)), [health]);
  const regionName = useMemo(() => {
    let dn: Intl.DisplayNames | undefined;
    try { dn = new Intl.DisplayNames([lang], { type: "region" }); } catch { /* old browser */ }
    return (code: string) => { try { return dn?.of(code.toUpperCase()) ?? code; } catch { return code; } };
  }, [lang]);
  const inGroup = (c: Channel, g: string) => (g === "all" ? true : g === "fav" ? favs.includes(c.id) : g === "recent" ? recent.includes(c.id) : g.startsWith("src:") ? c.sourceId === g.slice(4) : groupsOf(c).includes(g as GroupId));
  const visible = useMemo(() => {
    const list = channels.filter((c) => !c.hidden);
    if (hits) return hits.map((id) => list.find((c) => c.id === id)).filter((c): c is Channel => !!c);
    const ordered = group === "recent" ? recent.map((id) => list.find((c) => c.id === id)).filter((c): c is Channel => !!c) : group === "fav" ? favs.map((id) => list.find((c) => c.id === id)).filter((c): c is Channel => !!c) : list;
    const inActivity = ordered.filter((c) => inGroup(c, group) && (!country || c.country === country));
    const inSub = sub ? inActivity.filter((c) => subGroupOf(c, regionName) === sub) : inActivity;
    return dedupe && group !== "fav" && group !== "recent" ? collapseDuplicates(inSub, okIds).shown : inSub;
  }, [channels, hits, group, country, favs, recent, sub, dedupe, okIds, regionName]);
  const hiddenDupes = useMemo(() => {
    if (!dedupe || hits) return 0;
    const list = channels.filter((c) => !c.hidden && inGroup(c, group) && (!country || c.country === country) && (!sub || subGroupOf(c, regionName) === sub));
    return collapseDuplicates(list, okIds).hidden;
  }, [channels, dedupe, hits, group, country, sub, okIds, regionName]);
  // Groups inside the chosen activity (playlist group-title, else country), biggest first.
  const subGroups = useMemo(() => {
    const n = new Map<string, number>();
    for (const c of channels) if (!c.hidden && inGroup(c, group) && (!country || c.country === country)) { const g = subGroupOf(c, regionName); n.set(g, (n.get(g) ?? 0) + 1); }
    return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [channels, group, country, regionName]);
  const exact = useMemo(() => exactDuplicates(channels), [channels]);
  const deleteExact = () => {
    if (!exact.length || !window.confirm(`حذف ${exact.length} نسخة مكررة بنفس الرابط تمامًا؟ تُحفظ النسخة الأولى من كل قناة، ولا يمكن التراجع.`)) return;
    void run(async () => {
      setBulkBusy("جارٍ حذف النسخ المكررة…");
      for (let i = 0; i < exact.length; i += 10) await Promise.all(exact.slice(i, i + 10).map((c) => api.deleteChannel(c.id).catch(() => undefined)));
      setBulkBusy("");
      await refresh();
    });
  };
  const addAllLegal = () => void run(async () => {
    try {
      setBulkBusy("جارٍ إضافة كل قنوات الدليل المجاني (iptv-org)…");
      const r = await api.importCatalog({}, "iptv-org · كل القنوات", 20000);
      let added = r.added;
      for (const p of LEGAL_PLAYLISTS) {
        if (sources.some((x) => x.url === p.url)) continue;
        setBulkBusy(`جارٍ إضافة ${p.name}…`);
        const src = await api.addSource({ name: p.name, type: "m3u_url", url: p.url });
        added += (await api.syncSource(src.id).catch(() => ({ added: 0 }))).added ?? 0;
      }
      setMsg(`تمت إضافة ${added.toLocaleString()} قناة جديدة (تم تخطي ${r.skipped.toLocaleString()} موجودة مسبقًا).`);
      await refresh();
    } finally { setBulkBusy(""); }
  });
  const position = selected ? visible.findIndex((c) => c.id === selected.id) + 1 : 0;
  const zap = useCallback((step: number) => {
    if (!visible.length) return;
    const i = selected ? visible.findIndex((c) => c.id === selected.id) : -1;
    const next = visible[(i + step + visible.length) % visible.length];
    if (next) { playChannel(next); setLimit((l) => Math.max(l, ((i + step + visible.length) % visible.length) + 1)); }
  }, [visible, selected, playChannel]);
  const alternatives = useMemo(() => (selected ? alternativesFor(selected, channels) : []), [selected, channels]);
  // Keyboard / TV-remote zapping. Ignored while typing in a field.
  useEffect(() => {
    if (tab !== "live") return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === "PageDown" || k === "ChannelDown" || k === "MediaTrackNext" || (k === "ArrowDown" && !!selected && el?.tagName !== "BUTTON")) { e.preventDefault(); zap(1); }
      else if (k === "PageUp" || k === "ChannelUp" || k === "MediaTrackPrevious" || (k === "ArrowUp" && !!selected && el?.tagName !== "BUTTON")) { e.preventDefault(); zap(-1); }
      else if (/^[0-9]$/.test(k)) setNumBuf((b) => (b + k).slice(-4));
      else if ((k === "f" || k === "F") && selected) toggleFav(selected.id);
      else if ((k === "r" || k === "R") && selected) playChannel(selected);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, zap, selected, toggleFav, playChannel]);
  // Number entry: after a short pause jump to that position in the current list (like a TV remote).
  useEffect(() => {
    if (!numBuf) return;
    const t = setTimeout(() => {
      const c = visible[Number(numBuf) - 1];
      if (c) { playChannel(c); setLimit((l) => Math.max(l, Number(numBuf))); }
      setNumBuf("");
    }, 1200);
    return () => clearTimeout(t);
  }, [numBuf, visible, playChannel]);
  // Countries present in the chosen group (so "Europe" can be narrowed to France, Germany, ...), with counts.
  const countries = useMemo(() => {
    const n = new Map<string, number>();
    for (const c of channels) if (!c.hidden && c.country && inGroup(c, group)) n.set(c.country, (n.get(c.country) ?? 0) + 1);
    const names = (() => { try { return new Intl.DisplayNames([lang], { type: "region" }); } catch { return undefined; } })();
    return [...n].map(([code, count]) => ({ code, count, name: names?.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name));
  }, [channels, group, lang]);
  const counts = useMemo(() => groupCounts(channels.filter((c) => !c.hidden)), [channels]);
  // One chip per source the user added, named as they named it, so it is clear which channels came from which file/provider.
  const sourceCounts = useMemo(() => {
    const n = new Map<string, number>();
    for (const c of channels) if (!c.hidden && c.sourceId) n.set(c.sourceId, (n.get(c.sourceId) ?? 0) + 1);
    return n;
  }, [channels]);
  useEffect(() => setLimit(200), [group, hits, country, sub]);
  useEffect(() => { setCountry(""); setSub(""); }, [group]);
  useEffect(() => setSub(""), [country]);
  useEffect(() => { try { localStorage.setItem("receiver.dedupe", dedupe ? "1" : "0"); } catch { /* ignore */ } }, [dedupe]);
  useEffect(() => {
    if (group.startsWith("src:") && sources.length > 0 && !sources.some((x) => `src:${x.id}` === group)) setGroup("all"); // the source was deleted
  }, [group, sources]);

  // Zapping keeps the playing channel in view in the list beside the player.
  useEffect(() => {
    if (tab !== "live" || !selected) return;
    const id = requestAnimationFrame(() => document.querySelector(".ch-list .active, .ch-grid .active")?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    return () => cancelAnimationFrame(id);
  }, [tab, selected]);

  const ytSel = useMemo(() => (selected ? parseYouTube(selected.streamUrl, selected.name) : null), [selected]);
  useEffect(() => { if (selected && ytSel) setRecent(pushRecent(selected.id)); }, [selected, ytSel, playNonce]);
  const ytChannels = useMemo(() => channels.filter((c) => !c.hidden && parseYouTube(c.streamUrl)), [channels]);

  if (!signedIn) return <SignIn onDone={() => setSignedIn(true)} />;

  const L = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const tabLabel = (x: Tab) => x === "hub" ? L("الترفيه", "Hub") : x === "web" ? L("بحث الويب", "Web search") : x === "youtube" ? "YouTube" : x === "news" ? L("الرياضة والأخبار", "Sports & news") : x === "live" ? L("مباشر", "Live") : s[x];
  const go = (x: Tab) => {
    setMenu("");
    if (x === "youtube") { setTab("live"); setYtOpen(true); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setTab(x);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const favLabel = (id: string) => (favs.includes(id) ? L("إزالة من المفضلة", "Remove from favourites") : L("أضف إلى المفضلة", "Add to favourites"));
  const byId = (ids: string[]) => ids.map((id) => channels.find((c) => c.id === id && !c.hidden)).filter((c): c is Channel => !!c);
  const favChannels = byId(favs).slice(0, 24);
  const recentChannels = byId(recent).slice(0, 24);
  const recChannels = byId(recs).slice(0, 24);
  const nowSel = selected ? nowNext[selected.id] : undefined;
  const emptyText = hits ? s.noResults : channels.length > 0 ? L("لا قنوات في هذا التصنيف.", "No channels in this category.") : !loaded ? s.loading : stats && stats.channels > 0 ? `${s.loading} (${stats.channels.toLocaleString()})` : stats ? `${s.savedZero} ${stats.catalog > 0 ? s.catalogReady.replace("{n}", stats.catalog.toLocaleString()) : s.noChannelsYet}` : s.noChannelsYet;
  const onSearch = (q: string) => {
    setQuery(q);
    if (!q.trim()) return setHits(null);
    void run(async () => setHits((await api.search(q)).map((h) => h.id)));
  };

  return (
    <div className={`app tab-${tab}`} dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <header className="topbar">
        <button className="brand" onClick={() => go("live")} aria-label="Smart Receiver">
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span className="brand-name">Smart Receiver</span>
        </button>
        <nav className="topnav" aria-label={L("الأقسام", "Sections")}>
          {PRIMARY.map((x) => <button key={x} aria-pressed={tab === x} onClick={() => go(x)}><span aria-hidden="true">{TAB_ICON[x]}</span> {tabLabel(x)}</button>)}
          <div className="menu-wrap">
            <button aria-expanded={menu === "more"} aria-pressed={MORE.includes(tab)} onClick={() => setMenu(menu === "more" ? "" : "more")}>⋯ {L("المزيد", "More")}</button>
            {menu === "more" && (
              <div className="menu" role="menu">
                {MORE.map((x) => <button key={x} role="menuitem" aria-pressed={tab === x} onClick={() => go(x)}><span aria-hidden="true">{TAB_ICON[x]}</span> {tabLabel(x)}</button>)}
              </div>
            )}
          </div>
        </nav>
        <label className="searchpill">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            name="channel-search"
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            aria-label={s.search}
            placeholder={s.search}
            value={query}
            onChange={(e) => {
              // Browser/password-manager autofill (e.g. the saved username) fills this box without the user focusing it;
              // only typing counts as a search.
              if (document.activeElement !== e.target) return;
              if (tab !== "live") setTab("live");
              onSearch(e.target.value);
            }}
          />
          {query && <button type="button" className="clear" aria-label={L("مسح البحث", "Clear search")} onClick={() => onSearch("")}>✕</button>}
        </label>
        <button className="ghost langbtn" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{lang === "ar" ? "EN" : "ع"}</button>
        <div className="menu-wrap">
          <button className="avatar" aria-expanded={menu === "user"} aria-label={L("الحساب", "Account")} title={username} onClick={() => setMenu(menu === "user" ? "" : "user")}>{(username || "?").slice(0, 1).toUpperCase()}</button>
          {menu === "user" && (
            <div className="menu end" role="menu">
              {username && <p className="menu-who">{username}</p>}
              <button role="menuitem" onClick={() => go("manage")}>⚙ {s.manage}</button>
              <button role="menuitem" onClick={() => { setMenu(""); setLang(lang === "ar" ? "en" : "ar"); }}>🌐 {lang === "ar" ? "English" : "العربية"}</button>
              <button role="menuitem" className="danger" onClick={() => { setMenu(""); void api.logout().catch(() => undefined).finally(signOut); }}>⎋ {s.signOut}</button>
            </div>
          )}
        </div>
      </header>
      {menu && <div className="menu-backdrop" onClick={() => setMenu("")} aria-hidden="true" />}
      {msg && <p className="error banner" role="alert">{msg}<button className="ghost" aria-label={L("إغلاق", "Close")} onClick={() => setMsg("")}>✕</button></p>}

      {tab === "live" && (
        <div className="live">
          <section className={`stage${selected || yt ? "" : " idle"}`} aria-label={L("المشغّل", "Player")}>
            <div className="stage-slot" ref={slotRef}>
              <div className="stage-player">
                {yt ? (
                  <YtFrame item={yt} title={yt.title} />
                ) : selected && ytSel ? (
                  <YtFrame item={ytSel} title={selected.name} />
                ) : selected ? (
                  <>
                    <Player key={`${selected.id}:${playNonce}`} onFailed={() => setFailed(true)} onPlaying={() => { setFailed(false); setRecent(pushRecent(selected.id)); }} relayLabel={s.viaRelay} relayTip={s.viaRelayTip} playLabel={s.playBtn} fixedLabel={s.aiFixed} channelId={selected.id} onWatched={(sec) => void api.watch(selected.id, sec).catch(() => undefined)} />
                    {numBuf && <div className="numosd" aria-live="polite">{numBuf}</div>}
                  </>
                ) : (
                  <div className="stage-empty">
                    <div className="stage-orb" aria-hidden="true" />
                    <h2>{L("ماذا تشاهد الليلة؟", "What are you watching tonight?")}</h2>
                    <p>{s.pick}</p>
                    {numBuf && <div className="numosd" aria-live="polite">{numBuf}</div>}
                  </div>
                )}
              </div>
            </div>
            <aside className="stage-info">
              {yt ? (
                <div className="yt-now">
                  <span className="live-badge yt"><i />YouTube · {yt.kind === "live" ? L("بث مباشر", "Live") : yt.kind === "playlist" ? L("قائمة تشغيل", "Playlist") : L("فيديو", "Video")}</span>
                  <h2 dir="auto">{yt.title || "YouTube"}</h2>
                  <div className="yt-now-actions">
                    <button className="ghost" onClick={() => setYt(null)}>{selected ? L(`عودة إلى ${selected.name}`, `Back to ${selected.name}`) : L("إيقاف", "Stop")}</button>
                    {!ytOpen && <button className="ghost" onClick={() => setYtOpen(true)}>▶ {L("المزيد من يوتيوب", "More YouTube")}</button>}
                  </div>
                </div>
              ) : selected ? (
                <>
                  <div className="now-head">
                    <Logo channel={selected} size="lg" />
                    <div>
                      <span className="live-badge"><i />{L("مباشر", "LIVE")}{position ? ` · ${position}` : ""}</span>
                      <h2 dir="auto">{selected.name}</h2>
                      {selected.group && <small dir="auto">{selected.group}</small>}
                    </div>
                  </div>
                  <div className="epg-card">
                    <div className="epg-now">
                      <small>{s.now}{nowSel?.now ? ` · ${timeOf(nowSel.now.start, lang)} – ${timeOf(nowSel.now.stop, lang)}` : ""}</small>
                      <strong dir="auto">{nowSel?.now?.title ?? L("لا يتوفر دليل لهذه القناة", "No guide for this channel")}</strong>
                      <Progress value={progressOf(nowSel?.now, clock)} />
                    </div>
                    {nowSel?.next && <div className="epg-next"><small>{s.next} · {timeOf(nowSel.next.start, lang)}</small><span dir="auto">{nowSel.next.title}</span></div>}
                  </div>
                  <ChannelTools lang={lang} channel={selected} position={position} total={visible.length} isFav={favs.includes(selected.id)} alternatives={alternatives} failed={failed} onPrev={() => zap(-1)} onNext={() => zap(1)} onToggleFav={() => toggleFav(selected.id)} onReload={() => playChannel(selected)} onPlay={playChannel} />
                  <div className="stage-ai"><span>{L("مساعد التشغيل الذكي", "Smart playback assistant")}</span><AiButton s={s} lang={lang} channel={selected} channels={channels} onPick={(x) => playChannel(x)} onPlayed={playChannel} onNavigate={setTab} /></div>
                </>
              ) : (
                <div className="stage-tips">
                  <h3>{L("تحكّم كالتلفاز", "Control it like a TV")}</h3>
                  <ul>
                    <li><kbd>↑</kbd><kbd>↓</kbd> {L("تقليب القنوات", "Zap channels")}</li>
                    <li><kbd>0–9</kbd> {L("اكتب رقم القناة", "Type a channel number")}</li>
                    <li><kbd>F</kbd> {L("المفضلة", "Favourite")} · <kbd>R</kbd> {L("إعادة التشغيل", "Reload")}</li>
                  </ul>
                  {stats && <p className="stage-stats"><b>{channels.filter((c) => !c.hidden).length.toLocaleString()}</b> {L("قناة في قائمتك", "channels in your list")}</p>}
                </div>
              )}
            </aside>
          </section>

          <div className="side">
          {ytOpen && <YouTubePanel lang={lang} channels={ytChannels} recent={ytRecent} activeKey={yt ? ytKey(yt) : ""} activeChannelId={!yt && ytSel ? selected?.id : undefined} onPlay={playYt} onPlayChannel={playChannel} onClearRecent={() => setYtRecent(forgetYtRecent())} onClose={() => setYtOpen(false)} />}
          {!hits && (
            <div className="rails">
              <Rail title={`★ ${L("المفضلة", "Favourites")}`} channels={favChannels} activeId={selected?.id} onPlay={playChannel} />
              <Rail title={`🕘 ${L("تابع المشاهدة", "Continue watching")}`} channels={recentChannels} activeId={selected?.id} onPlay={playChannel} action={<button className="ghost small" onClick={() => { clearRecent(); setRecent([]); }}>{L("مسح", "Clear")}</button>} />
              <Rail title={`✦ ${s.forYou}`} channels={recChannels} activeId={selected?.id} onPlay={playChannel} />
            </div>
          )}

          <section className="browser" aria-label={L("القنوات", "Channels")}>
            <div className="browser-bar">
              <h2>{hits ? L(`نتائج البحث (${visible.length})`, `Search results (${visible.length})`) : L("القنوات", "Channels")} {!hits && <small>{visible.length.toLocaleString()}</small>}</h2>
              <div className="browser-opts">
                <label className="switch"><input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} /> <span>{L("إخفاء المكررات", "Hide duplicates")}{dedupe && hiddenDupes > 0 ? ` (${hiddenDupes})` : ""}</span></label>
                {countries.length > 1 && !hits && (
                  <select aria-label={s.country} value={country} onChange={(e) => setCountry(e.target.value)}>
                    <option value="">{s.allCountries}</option>
                    {countries.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.count})</option>)}
                  </select>
                )}
                <button className="cleanup-btn nile" onClick={() => setNilesat(true)}>📡 {L("قنوات النايل سات", "Nilesat channels")}</button>
                <button className="cleanup-btn" onClick={() => setCleanup(true)} disabled={!channels.length}>🧹 {L("حذف المكررات والترتيب", "Duplicates & order")}{exact.length ? <small>{exact.length.toLocaleString()}</small> : null}</button>
                <div className="seg" role="group" aria-label={L("طريقة العرض", "View")}>
                  <button aria-pressed={view === "grid"} onClick={() => setView("grid")} title={L("بطاقات", "Cards")}>▦</button>
                  <button aria-pressed={view === "list"} onClick={() => setView("list")} title={L("قائمة", "List")}>☰</button>
                </div>
              </div>
            </div>
            {!hits && (
              <div className="chips" role="tablist" aria-label={L("التصنيفات", "Categories")}>
                {GROUP_ORDER.filter((g) => g === "all" || counts[g] > 0).map((g) => (
                  <button key={g} role="tab" aria-selected={group === g} onClick={() => setGroup(g)}>
                    <span aria-hidden="true">{GROUP_ICON[g]}</span>{s[`g_${g}` as keyof typeof s]} <small>{counts[g]}</small>
                  </button>
                ))}
                <button role="tab" aria-selected={group === "fav"} onClick={() => setGroup("fav")}><span aria-hidden="true">★</span>{L("المفضلة", "Favourites")} <small>{favs.length}</small></button>
                <button role="tab" aria-selected={group === "recent"} onClick={() => setGroup("recent")}><span aria-hidden="true">🕘</span>{L("شوهدت مؤخرًا", "Recent")} <small>{recent.length}</small></button>
                {sources.filter((src) => src.type !== "xmltv").map((src) => (
                  <button key={src.id} className="srcchip" role="tab" aria-selected={group === `src:${src.id}`} onClick={() => setGroup(`src:${src.id}`)} title={sourceCounts.get(src.id) ? undefined : s.emptySource}>
                    <span aria-hidden="true">▤</span>{src.name} <small>{sourceCounts.get(src.id) ?? 0}</small>
                  </button>
                ))}
              </div>
            )}
            {!hits && subGroups.length > 1 && (
              <div className="chips sub" role="tablist" aria-label={L("المجموعات داخل التصنيف", "Groups in this category")}>
                <button role="tab" aria-selected={sub === ""} onClick={() => setSub("")}>{L("كل المجموعات", "All groups")} <small>{subGroups.length}</small></button>
                {subGroups.length <= 30 ? subGroups.map(([g, n]) => (
                  <button key={g} role="tab" aria-selected={sub === g} onClick={() => setSub(g)}>{g} <small>{n}</small></button>
                )) : (
                  <select aria-label={L("المجموعة", "Group")} value={sub} onChange={(e) => setSub(e.target.value)}>
                    <option value="">{L("اختر مجموعة…", "Choose a group…")}</option>
                    {subGroups.map(([g, n]) => <option key={g} value={g}>{g} ({n})</option>)}
                  </select>
                )}
              </div>
            )}

            {visible.length === 0 && (
              <div className="empty" role="status">
                <p>{emptyText}</p>
                {loaded && channels.length === 0 && <button className="primary" disabled={!!bulkBusy} onClick={addAllLegal}>＋ {L("أضف كل القنوات المجانية القانونية", "Add all free legal channels")}</button>}
              </div>
            )}

            {visible.length > 0 && (view === "grid" ? (
              <ul className="ch-grid">
                {visible.slice(0, limit).map((c, i) => (
                  <ChannelCard key={c.id} channel={c} index={i + 1} active={selected?.id === c.id} fav={favs.includes(c.id)} now={nowNext[c.id]?.now} favLabel={favLabel(c.id)} onPlay={() => playChannel(c)} onFav={() => toggleFav(c.id)}
                    extra={<AiButton s={s} lang={lang} channel={c} channels={channels} onPick={(x) => playChannel(x)} onPlayed={playChannel} onNavigate={setTab} />} />
                ))}
              </ul>
            ) : (
              <ul className="ch-list">
                {visible.slice(0, limit).map((c, i) => (
                  <ChannelRow key={c.id} channel={c} index={i + 1} active={selected?.id === c.id} fav={favs.includes(c.id)} now={nowNext[c.id]?.now} favLabel={favLabel(c.id)} onPlay={() => playChannel(c)} onFav={() => toggleFav(c.id)}
                    extra={<AiButton s={s} lang={lang} channel={c} channels={channels} onPick={(x) => playChannel(x)} onPlayed={playChannel} onNavigate={setTab} />} />
                ))}
              </ul>
            ))}
            {visible.length > limit && <button className="more" onClick={() => setLimit((n) => n + 300)}>{s.showMore} ({(visible.length - limit).toLocaleString()})</button>}

            <details className="drawer">
              <summary>🛠 {L("أدوات الصيانة والتنظيف", "Maintenance tools")}</summary>
              <div className="drawer-body">
                <div className="bulkbar">
                  <button type="button" disabled={!!bulkBusy || !channels.length} onClick={() => setCleanup(true)}>🧹 {L("حذف المكررات وترتيب القنوات", "Delete duplicates & re-order")}</button>
                  <button type="button" className="primary" disabled={!!bulkBusy} onClick={addAllLegal}>＋ {L("إضافة كل القنوات المجانية القانونية", "Add all free legal channels")}</button>
                  {bulkBusy && <span className="hint" role="status">{bulkBusy}</span>}
                </div>
                <button onClick={() => setShowAudit((v) => !v)}>{showAudit ? "إخفاء تقرير الفحص" : "فحص التكرارات والروابط — دون حذف"}</button>
                {showAudit && <div role="region" aria-label="تقرير تدقيق القنوات" className="audit">
                  <strong>تقرير جميع القنوات المحمّلة من المصادر المتاحة (قراءة فقط)</strong>
                  <p>إجمالي القنوات: {channels.length} · مجموعات روابط مكررة: {audit.sameUrl.length} · مجموعات أسماء مكررة: {audit.sameName.length} · روابط مفقودة أو غير معروفة: {audit.invalid.length}</p>
                  <p>حالة التشغيل غير مفحوصة: {channels.length}. لا يمكن اعتبار الرابط متعطلًا دون اختبار بث موثوق؛ لم تُرسل طلبات اختبار ولم تُعدّل أي قناة.</p>
                  <button onClick={downloadAudit}>تنزيل تقرير CSV بالتفاصيل</button>
                  <section aria-label="فحص تشغيل القنوات" className="audit-health">
                    <h3>حالة تشغيل القنوات من جميع المصادر</h3>
                    <p>فحص قراءة فقط باستخدام تشخيص الخادم؛ قد لا يعكس بالضرورة التشغيل على التلفاز.</p>
                    <button disabled={healthBusy || !channels.length} onClick={() => void checkChannelHealth()}>{healthBusy ? "جارٍ الفحص..." : "فحص جميع القنوات دون حذف"}</button>
                    {healthBusy && <progress value={healthProgress} max={channels.length || 1} />}
                    <p>تم فحص {Object.keys(health).length} من {channels.length} قناة · تعمل: {Object.values(health).filter(x=>x.status==="تعمل").length} · فشل: {Object.values(health).filter(x=>x.status==="فشل").length} · غير مؤكدة: {Object.values(health).filter(x=>x.status==="غير مؤكدة").length}</p>
                    <div className="audit-list">
                      {channels.filter(c=>health[c.id] && health[c.id]?.status!=="تعمل").slice(0,200).map(c=><p key={c.id}><strong>{c.name}</strong> — {health[c.id]?.status} — {health[c.id]?.detail}</p>)}
                    </div>
                  </section>
                  {audit.sameUrl.slice(0, 15).map((g, i) => <p key={"url"+i}>رابط مكرر ({g.length}): {g.map((c) => c.name).join("، ")}</p>)}
                  {audit.sameName.slice(0, 15).map((g, i) => <p key={"name"+i}>اسم مكرر ({g.length}): {g.map((c) => c.name).join("، ")}</p>)}
                </div>}
              </div>
            </details>
          </section>
          </div>
        </div>
      )}
      <div className="page">
        {tab === "hub" && <HubView onNavigate={setTab} channels={channels} refresh={refresh} />}
        {tab === "web" && <WebSearchView lang={lang} />}
        {tab === "news" && <><SportsView channels={channels} onPlay={(c) => { playChannel(c); setTab("live"); }} /><SportsNewsView /></>}
        {tab === "guide" && <GuideView channels={channels.filter((c) => !c.hidden)} />}
        {tab === "catalog" && <CatalogView s={s} run={run} refresh={refresh} />}
        {tab === "premium" && <PremiumView s={s} lang={lang} channels={channels} refresh={refresh} run={run} onPlay={(c) => { playChannel(c); setTab("live"); }} />}
        {tab === "manage" && <ManageView s={s} channels={channels} suggestions={suggestions} refresh={refresh} run={run} onAccountDeleted={signOut} />}
      </div>

      {nilesat && <NilesatPanel lang={lang} favs={favs} onClose={() => setNilesat(false)} onCleanup={() => { setNilesat(false); setCleanup(true); }} onDone={async () => { await refresh(); setHits(null); setQuery(""); setGroup("arabic"); }} />}
      {cleanup && <CleanupPanel lang={lang} channels={channels} favs={favs} regionName={regionName} okIds={okIds} onClose={() => setCleanup(false)} onDone={refresh} />}
      <nav className="bottombar" aria-label={L("التنقل", "Navigation")}>
        {BOTTOM.map((x) => <button key={x} aria-pressed={tab === x} onClick={() => go(x)}><span aria-hidden="true">{TAB_ICON[x]}</span><small>{tabLabel(x)}</small></button>)}
        <button aria-pressed={MORE.includes(tab) || tab === "catalog"} onClick={() => setMenu(menu === "more" ? "" : "more")}><span aria-hidden="true">⋯</span><small>{L("المزيد", "More")}</small></button>
      </nav>
      {menu === "more" && (
        <div className="sheet" role="menu">
          {[...MORE, "catalog" as Tab].map((x) => <button key={x} role="menuitem" aria-pressed={tab === x} onClick={() => go(x)}><span aria-hidden="true">{TAB_ICON[x]}</span> {tabLabel(x)}</button>)}
        </div>
      )}
    </div>
  );
}
