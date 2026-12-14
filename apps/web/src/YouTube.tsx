import { useState, type FormEvent } from "react";
import type { Channel } from "./api";
import { embedUrl, isHandleLink, parseYouTube, thumbOf, ytKey, type YtItem } from "./youtube";

/** Plays one YouTube video, live channel or playlist inside the stage, starting at once. */
export function YtFrame({ item, title }: { item: YtItem; title: string }) {
  return (
    <div className="yt-frame">
      <iframe key={ytKey(item)} title={title || "YouTube"} src={embedUrl(item)} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    </div>
  );
}

const kindLabel = (k: YtItem["kind"], ar: boolean) => (k === "live" ? (ar ? "بث مباشر" : "Live") : k === "playlist" ? (ar ? "قائمة تشغيل" : "Playlist") : ar ? "فيديو" : "Video");

function Tile({ item, active, ar, onPlay }: { item: YtItem; active: boolean; ar: boolean; onPlay: () => void }) {
  const thumb = thumbOf(item);
  return (
    <li>
      <button className={`yt-tile${active ? " active" : ""}`} onClick={onPlay} aria-pressed={active}>
        <span className="yt-thumb">{thumb ? <img src={thumb} alt="" loading="lazy" /> : <span aria-hidden="true">{item.kind === "live" ? "📡" : "☰"}</span>}<i aria-hidden="true">▶</i></span>
        <span className="yt-tile-text"><strong dir="auto">{item.title || kindLabel(item.kind, ar)}</strong><small>{kindLabel(item.kind, ar)}</small></span>
      </button>
    </li>
  );
}

/** Paste a YouTube link and it plays straight away in the stage; the viewer's YouTube channels and recent plays are one tap away. */
export function YouTubePanel({ lang, channels, recent, activeKey, activeChannelId, onPlay, onPlayChannel, onClearRecent, onClose }: {
  lang: "ar" | "en"; channels: Channel[]; recent: YtItem[]; activeKey: string; activeChannelId?: string;
  onPlay: (item: YtItem) => void; onPlayChannel: (c: Channel) => void; onClearRecent: () => void; onClose: () => void;
}) {
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const item = parseYouTube(input);
    if (item) { setError(""); setInput(""); onPlay(item); return; }
    setError(isHandleLink(input)
      ? L("رابط القناة بالاسم (@) لا يعمل هنا. افتح البث المباشر أو الفيديو في يوتيوب، ثم ألصق رابطه.", "Channel @name links can't play here. Open the live stream or video on YouTube and paste its link.")
      : L("هذا ليس رابط يوتيوب صالحًا. ألصق رابط فيديو أو بث مباشر أو قائمة تشغيل.", "That isn't a YouTube link. Paste a video, live or playlist link."));
  };
  return (
    <section className="yt-panel" aria-label="YouTube">
      <div className="yt-head">
        <h2><span className="yt-logo" aria-hidden="true">▶</span> YouTube</h2>
        <button className="ghost small" onClick={onClose} aria-label={L("إغلاق يوتيوب", "Close YouTube")}>✕</button>
      </div>
      <form className="yt-form" onSubmit={submit}>
        <input dir="ltr" inputMode="url" value={input} onChange={(e) => { setInput(e.target.value); setError(""); }} placeholder={L("ألصق رابط فيديو أو بث مباشر من يوتيوب", "Paste a YouTube video or live link")} aria-label={L("رابط يوتيوب", "YouTube link")} />
        <button className="primary" type="submit" disabled={!input.trim()}>{L("شغّل", "Play")}</button>
      </form>
      {error && <p className="yt-error" role="alert">{error}</p>}
      {channels.length > 0 && (
        <>
          <h3>{L("قنواتك على يوتيوب", "Your YouTube channels")} <small>{channels.length}</small></h3>
          <ul className="yt-tiles">
            {channels.map((c) => {
              const item = parseYouTube(c.streamUrl, c.name);
              return item ? <Tile key={c.id} item={item} ar={ar} active={activeChannelId === c.id} onPlay={() => onPlayChannel(c)} /> : null;
            })}
          </ul>
        </>
      )}
      {recent.length > 0 && (
        <>
          <h3>{L("شاهدتَ مؤخرًا", "Recently played")} <button className="ghost small" onClick={onClearRecent}>{L("مسح", "Clear")}</button></h3>
          <ul className="yt-tiles">
            {recent.map((r) => <Tile key={ytKey(r)} item={r} ar={ar} active={activeKey === ytKey(r)} onPlay={() => onPlay(r)} />)}
          </ul>
        </>
      )}
      {!channels.length && !recent.length && <p className="yt-hint">{L("بضغطة واحدة يبدأ التشغيل في الشاشة الثابتة، دون مغادرة المنصة.", "One tap and it plays in the fixed screen, without leaving the app.")}</p>}
    </section>
  );
}
