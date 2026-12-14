import { useMemo, useState } from "react";
import { api, type Channel } from "./api";
import type { Lang } from "./i18n";
import { planCleanup, subGroupOf } from "./organize";
import { channelKey } from "./tools";
import { Logo } from "./ChannelBrowser";

const CHUNK = 2000;

/** Shows exactly what a clean-up would remove and the proposed new order; nothing changes until the user presses a button. */
export function CleanupPanel({ lang, channels, favs, regionName, okIds, onClose, onDone }: {
  lang: Lang; channels: Channel[]; favs: string[]; regionName: (code: string) => string; okIds: Set<string>;
  onClose: () => void; onDone: () => Promise<unknown>;
}) {
  const L = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const [dropSameName, setDropSameName] = useState(false);
  const [busy, setBusy] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const plan = useMemo(() => planCleanup(channels, favs, regionName, okIds), [channels, favs, regionName, okIds]);
  const order = useMemo(() => plan.order(dropSameName), [plan, dropSameName]);
  const toDelete = useMemo(() => (dropSameName ? [...plan.exact, ...plan.sameName] : plan.exact), [plan, dropSameName]);

  // A few examples so the user can see what "duplicate" means in their own list.
  const examples = useMemo(() => {
    const n = new Map<string, { name: string; count: number }>();
    for (const c of toDelete) {
      const k = channelKey(c.name) || c.name;
      const cur = n.get(k);
      n.set(k, { name: cur?.name ?? c.name, count: (cur?.count ?? 0) + 1 });
    }
    return [...n.values()].sort((a, b) => b.count - a.count).slice(0, 8);
  }, [toDelete]);
  // The new order as sections: which category/group comes first and how many channels each holds.
  const sections = useMemo(() => {
    const out: { label: string; count: number }[] = [];
    const favSet = new Set(favs);
    for (const c of order) {
      const label = favSet.has(c.id) ? L("★ المفضلة", "★ Favourites") : subGroupOf(c, regionName);
      const last = out[out.length - 1];
      if (last && last.label === label) last.count++;
      else out.push({ label, count: 1 });
    }
    return out;
  }, [order, favs, regionName, lang]);

  const removeDupes = async () => {
    const ids = toDelete.map((c) => c.id);
    for (let i = 0; i < ids.length; i += CHUNK) {
      setBusy(L(`جارٍ حذف المكررات… ${Math.min(i + CHUNK, ids.length).toLocaleString()} من ${ids.length.toLocaleString()}`, `Deleting duplicates… ${Math.min(i + CHUNK, ids.length)} of ${ids.length}`));
      await api.deleteChannels(ids.slice(i, i + CHUNK));
    }
    return ids.length;
  };
  const applyOrder = async () => {
    const ids = order.map((c) => c.id);
    for (let i = 0; i < ids.length; i += CHUNK) {
      setBusy(L(`جارٍ حفظ الترتيب… ${Math.min(i + CHUNK, ids.length).toLocaleString()} من ${ids.length.toLocaleString()}`, `Saving the order… ${Math.min(i + CHUNK, ids.length)} of ${ids.length}`));
      await api.reorderChannels(ids.slice(i, i + CHUNK), i);
    }
  };
  const go = async (what: "dupes" | "order" | "both") => {
    const msg = what === "order"
      ? L(`ترتيب ${order.length.toLocaleString()} قناة بالترتيب المقترح؟ يمكنك تغييره لاحقًا.`, `Re-order ${order.length} channels as proposed?`)
      : L(`حذف ${toDelete.length.toLocaleString()} نسخة مكررة نهائيًا${what === "both" ? " ثم ترتيب القنوات" : ""}؟ تبقى نسخة واحدة من كل قناة، ولا يمكن التراجع عن الحذف.`, `Permanently delete ${toDelete.length} duplicate copies${what === "both" ? " and then re-order" : ""}? One copy of each channel stays. This cannot be undone.`);
    if (!window.confirm(msg)) return;
    setError(""); setDone("");
    try {
      let removed = 0;
      if (what !== "order") removed = await removeDupes();
      if (what !== "dupes") await applyOrder();
      setBusy(L("جارٍ تحديث القائمة…", "Refreshing the list…"));
      await onDone();
      setDone(what === "order" ? L("تم ترتيب القنوات.", "Channels re-ordered.") : L(`تم حذف ${removed.toLocaleString()} نسخة مكررة${what === "both" ? " وترتيب القنوات" : ""}.`, `Deleted ${removed} duplicates${what === "both" ? " and re-ordered" : ""}.`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={L("تنظيف القنوات وترتيبها", "Clean up and re-order")} onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="modal-card cleanup">
        <header className="modal-head">
          <h2>🧹 {L("تنظيف القنوات وترتيبها", "Clean up and re-order")}</h2>
          <button className="ghost" disabled={!!busy} onClick={onClose} aria-label={L("إغلاق", "Close")}>✕</button>
        </header>
        <div className="cleanup-stats">
          <div><b>{channels.length.toLocaleString()}</b><small>{L("قناة محفوظة", "saved channels")}</small></div>
          <div className="warn"><b>{plan.exact.length.toLocaleString()}</b><small>{L("نسخة بالرابط نفسه تمامًا", "exact link copies")}</small></div>
          <div><b>{plan.sameName.length.toLocaleString()}</b><small>{L("نسخة بالاسم نفسه ورابط آخر", "same name, other link")}</small></div>
          <div className="ok"><b>{order.length.toLocaleString()}</b><small>{L("قناة تبقى بعد التنظيف", "channels after clean-up")}</small></div>
        </div>
        <label className="switch big">
          <input type="checkbox" checked={dropSameName} disabled={!!busy} onChange={(e) => setDropSameName(e.target.checked)} />
          <span>{L(`احذف أيضًا النسخ ذات الاسم نفسه (${plan.sameName.length.toLocaleString()}) وأبقِ أفضلها`, `Also delete same-name copies (${plan.sameName.length}) and keep the best one`)}
            <small>{L("هذه روابط بديلة للقناة نفسها؛ يستخدمها المشغّل حين يتعطل الرابط الأساسي. حذفها يفقدك هذا البديل.", "These are backup links the player uses when the main link fails; deleting them loses that fallback.")}</small></span>
        </label>
        {examples.length > 0 && (
          <section>
            <h3>{L("أمثلة مما سيُحذف", "Examples of what would be deleted")}</h3>
            <ul className="cleanup-examples">{examples.map((x) => <li key={x.name}><span dir="auto">{x.name}</span><small>{L(`${x.count} نسخة زائدة`, `${x.count} extra`)}</small></li>)}</ul>
          </section>
        )}
        <section>
          <h3>{L("الترتيب المقترح", "Proposed order")}</h3>
          <p className="hint">{L("المفضلة أولًا، ثم القنوات العربية، ثم بقية التصنيفات بالترتيب المعتاد؛ وداخل كل تصنيف حسب المجموعة (MBC، beIN…) ثم الاسم. القنوات المخفية في آخر القائمة.", "Favourites first, then Arabic, then the other categories; inside each by group (MBC, beIN…) and then by name. Hidden channels go last.")}</p>
          <ol className="cleanup-sections">{sections.slice(0, 14).map((x, i) => <li key={i}><span dir="auto">{x.label}</span><small>{x.count.toLocaleString()}</small></li>)}{sections.length > 14 && <li className="hint">{L(`و${(sections.length - 14).toLocaleString()} مجموعة أخرى`, `and ${sections.length - 14} more groups`)}</li>}</ol>
          <ol className="cleanup-first">{order.slice(0, 12).map((c, i) => <li key={c.id}><span className="chnum">{i + 1}</span><Logo channel={c} size="sm" /><span dir="auto">{c.name}</span></li>)}</ol>
        </section>
        <p className="cleanup-note">{L("يطبَّق التغيير على قائمتك المحفوظة نفسها، فيظهر في كل أجهزتك وفي الموقع الحي أيضًا.", "Changes apply to your saved list, so they show on every device and on the live site too.")}</p>
        {busy && <p className="hint" role="status">{busy}</p>}
        {done && <p className="ok-text" role="status">{done}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button className="primary" disabled={!!busy || (!toDelete.length && !order.length)} onClick={() => void go(toDelete.length ? "both" : "order")}>{toDelete.length ? L(`حذف ${toDelete.length.toLocaleString()} مكررًا وترتيب القنوات`, `Delete ${toDelete.length} duplicates and re-order`) : L("ترتيب القنوات", "Re-order channels")}</button>
          {toDelete.length > 0 && <button disabled={!!busy} onClick={() => void go("dupes")}>{L("حذف المكررات فقط", "Delete duplicates only")}</button>}
          <button disabled={!!busy || !order.length} onClick={() => void go("order")}>{L("الترتيب فقط", "Re-order only")}</button>
        </div>
      </div>
    </div>
  );
}
