import { useState, type CSSProperties, type ReactNode } from "react";
import type { Channel, Programme } from "./api";

/** A stable hue per channel name, so channels without a logo still get a recognisable tile. */
const hueOf = (name: string) => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) % 360;
  return h;
};
const initials = (name: string) => {
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "TV";
  const first = [...words[0]!];
  return words.length > 1 ? `${first[0]}${[...words[1]!][0]}` : first.slice(0, 2).join("");
};

export function Logo({ channel, size = "md" }: { channel: Pick<Channel, "name" | "logoUrl">; size?: "sm" | "md" | "lg" }) {
  const [broken, setBroken] = useState(false);
  const h = hueOf(channel.name);
  return (
    <span className={`ch-logo ${size}`} style={{ "--h": String(h) } as CSSProperties} aria-hidden="true">
      {channel.logoUrl && !broken
        ? <img src={channel.logoUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
        : <b>{initials(channel.name)}</b>}
    </span>
  );
}

/** 0..1 share of the programme already shown, or undefined when the times are unknown. */
export function progressOf(p: Programme | undefined, now = Date.now()): number | undefined {
  if (!p) return undefined;
  const a = Date.parse(p.start), b = Date.parse(p.stop);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return undefined;
  return Math.min(1, Math.max(0, (now - a) / (b - a)));
}

export const timeOf = (iso: string | undefined, lang: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString(lang === "ar" ? "ar-EG" : undefined, { hour: "numeric", minute: "2-digit" });
};

export function Progress({ value }: { value: number | undefined }) {
  if (value === undefined) return null;
  return <span className="ch-progress" role="presentation"><i style={{ width: `${Math.round(value * 100)}%` }} /></span>;
}

export function ChannelCard({ channel, index, active, fav, now, onPlay, onFav, favLabel, extra }: {
  channel: Channel; index: number; active: boolean; fav: boolean; now?: Programme;
  onPlay: () => void; onFav: () => void; favLabel: string; extra?: ReactNode;
}) {
  return (
    <li className={`ch-card${active ? " active" : ""}`}>
      <button className="ch-card-main" onClick={onPlay} aria-current={active ? "true" : undefined}>
        <span className="ch-card-art">
          <Logo channel={channel} size="lg" />
          <span className="ch-num">{index}</span>
          {active && <span className="ch-live"><i />LIVE</span>}
        </span>
        <span className="ch-card-text">
          <strong dir="auto">{channel.name}</strong>
          <small dir="auto">{now?.title ?? channel.group ?? " "}</small>
        </span>
        <Progress value={progressOf(now)} />
      </button>
      <span className="ch-card-actions">
        <button type="button" className={fav ? "star on" : "star"} aria-pressed={fav} aria-label={favLabel} title={favLabel} onClick={onFav}>{fav ? "★" : "☆"}</button>
        {extra}
      </span>
    </li>
  );
}

export function ChannelRow({ channel, index, active, fav, now, onPlay, onFav, favLabel, extra }: Parameters<typeof ChannelCard>[0]) {
  return (
    <li className={`ch-row${active ? " active" : ""}`}>
      <span className="chnum">{index}</span>
      <button className="row" onClick={onPlay} aria-current={active ? "true" : undefined}>
        <Logo channel={channel} size="sm" />
        <span className="ch-row-text">
          <strong dir="auto">{channel.name}</strong>
          <small dir="auto">{now?.title ?? channel.group ?? ""}</small>
          <Progress value={progressOf(now)} />
        </span>
      </button>
      <button type="button" className={fav ? "star on" : "star"} aria-pressed={fav} aria-label={favLabel} title={favLabel} onClick={onFav}>{fav ? "★" : "☆"}</button>
      {extra}
    </li>
  );
}

/** A horizontal strip of channels (favourites, recently watched, picked for you). */
export function Rail({ title, channels, activeId, onPlay, action }: {
  title: string; channels: Channel[]; activeId?: string; onPlay: (c: Channel) => void; action?: ReactNode;
}) {
  if (!channels.length) return null;
  return (
    <section className="rail" aria-label={title}>
      <header className="rail-head"><h3>{title}</h3>{action}</header>
      <ul className="rail-track">
        {channels.map((c) => (
          <li key={c.id}>
            <button className={c.id === activeId ? "rail-item active" : "rail-item"} onClick={() => onPlay(c)}>
              <Logo channel={c} size="md" />
              <span dir="auto">{c.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
