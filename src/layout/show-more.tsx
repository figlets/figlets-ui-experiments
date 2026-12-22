// "Show more": optional parts of a dataset (a video, a signal, the brain…), listed with their download
// size and switched on by the person; nothing is fetched until then. In React the app simply mounts
// a widget when its element is on:
//
//   const els = createElements({ video: false, pupil: false, spikes: true });
//   <ShowMore elements={els} items={[{ id: "video", label: "Left camera video", size: "streamed", group: "Behaviour" }, …]} />
//   {useElement(els, "video") && <VideoScreen … />}
//
// Each row is a switch, the label, a one-line summary (`short` · `size`) and the live load state; a
// row opens in place for its description, its data's status, quick toggles and settings. Items with a
// `group` are shown under group headings, in order of first appearance. Put it in a <Rail> (a sidebar)
// or over a stage; it fills its container's width.
import { useEffect, useState, type ReactNode } from "react";
import { createStore, useStore, useResource, useSettings, type Store, type Resource, type Settings } from "../core/index";
import { SettingsButton } from "./components";

export type Elements = Store<Record<string, boolean>>;
/** The on/off state of a set of elements, with their initial values. */
export const createElements = (initial: Record<string, boolean>): Elements => createStore({ ...initial });
/** Whether one element is on (re-renders when it changes). */
export const useElement = (els: Elements, id: string) => useStore(els, (v) => !!v[id]);
export const setElement = (els: Elements, id: string, on: boolean) => els.set((v) => ({ ...v, [id]: on }));

/** a boolean setting offered as a quick toggle under an element */
export type QuickToggle = { key: string; label: string; hint?: string };
export type ElementItem = {
  id: string; label: string;
  /** what switching it on costs, e.g. "≈ 5 MB" or "streamed" */
  size?: string;
  /** a few words under the label (e.g. "eye tracking"); the size follows it */
  short?: string;
  /** heading to list it under (e.g. "Behaviour", "Neural", "Analysis") */
  group?: string;
  /** a key that shows it (e.g. a camera view), shown beside the label */
  key?: string;
  /** another element it needs (shown while that one is off) */
  needs?: string;
  /** what it is (shown when the row is opened) */
  description?: string;
  /** why it can't be switched on in this dataset (greys it out) */
  unavailable?: string;
  /** its data: the row shows their loading progress */
  resources?: Resource[];
  /** its settings (⚙), and boolean settings to offer as quick toggles under the row while on */
  settings?: Settings<any>;
  quick?: QuickToggle[] | (() => QuickToggle[]);
  /** a note under the row while on (e.g. what's missing and a button to fix it) */
  note?: ReactNode;
};

export function ShowMore({ elements, items, title = "Show more", footer, count = true }: {
  elements: Elements; items: ElementItem[]; title?: ReactNode; footer?: ReactNode; count?: boolean;
}) {
  const on = useStore(elements);
  const [open, setOpen] = useState<string | null>(null);
  const groups: { name: string; items: ElementItem[] }[] = [];
  for (const it of items) {
    const name = it.group ?? "";
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, items: [] }));
    g.items.push(it);
  }
  const n = items.filter((it) => on[it.id]).length;
  return (
    <div className="fg-elements">
      {title && <div className="fg-elements-hd"><span className="fg-eyebrow">{title}</span>{count && <span className="fg-faint">{n} on</span>}</div>}
      {groups.map((g) => (
        <section key={g.name} className="fg-el-group">
          {g.name && <div className="fg-el-group-hd">{g.name}</div>}
          {g.items.map((it) => (
            <Row key={it.id} it={it} on={!!on[it.id]} needsOn={it.needs ? !!on[it.needs] : true}
              set={(v) => setElement(elements, it.id, v)} open={open === it.id} toggle={() => setOpen(open === it.id ? null : it.id)} />
          ))}
        </section>
      ))}
      {footer && <div className="fg-elements-ft">{footer}</div>}
    </div>
  );
}

const statusText = (r: Resource) => {
  const s = r.state;
  if (s.status === "loading") return `loading ${Math.round((s.progress ?? 0) * 100)}%`;
  if (s.status === "absent") return r.absentNote ?? "not in this dataset";
  if (s.status === "error") return `error: ${s.error}`;
  if (s.status === "idle") return "not loaded";
  return r.detail ?? "loaded";
};

function Row({ it, on, needsOn, set, open, toggle }: { it: ElementItem; on: boolean; needsOn: boolean; set: (v: boolean) => void; open: boolean; toggle: () => void }) {
  const rs = it.resources ?? [];
  const states = rs.map((r) => useResource(r, false));   // a fixed list per item
  // switching an element on starts loading its data (streamed resources fetch their index only)
  useEffect(() => { if (on && !it.unavailable) for (const r of rs) r.load(); }, [on]);   // eslint-disable-line react-hooks/exhaustive-deps
  const loading = states.filter((s) => s.status === "loading");
  const pct = loading.length ? Math.max(0.02, loading.reduce((a, s) => a + (s.progress ?? 0), 0) / loading.length) : 0;
  const failed = states.some((s) => s.status === "error");
  const status = it.unavailable ? "unavailable" : failed ? "error" : loading.length ? "loading" : on ? "on" : "off";
  const sub = it.unavailable ?? (it.needs && !needsOn && !on ? `needs ${it.needs}${it.size ? ` · ${it.size}` : ""}` : [it.short, it.size].filter(Boolean).join(" · "));
  return (
    <div className={`fg-el ${status}${open ? " open" : ""}`}>
      <div className="fg-el-row">
        <Switch on={on} disabled={!!it.unavailable} onChange={set}
          title={it.unavailable ?? (on ? `Hide ${it.label}` : `Show ${it.label}${it.size ? ` (${it.size})` : ""}`)} />
        <button className="fg-el-name" onClick={toggle} aria-expanded={open}>
          <span className="nm">{it.label}{it.key && <kbd>{it.key}</kbd>}</span>
          {sub && <span className="sub" title={sub}>{sub}</span>}
        </button>
        <span className="fg-el-meta">{failed ? "failed" : loading.length ? `${Math.round(pct * 100)}%` : ""}</span>
        <button className="fg-chev" onClick={toggle} aria-label={open ? "Less" : "More"} />
      </div>
      {loading.length > 0 && <div className="fg-el-progress"><i style={{ width: `${pct * 100}%` }} /></div>}
      {open && (
        <div className="fg-el-detail">
          {it.description && <p>{it.description}</p>}
          {rs.length > 0 && <table className="fg-kv"><tbody>{rs.map((r) => <ResRow key={r.id} r={r} />)}</tbody></table>}
          {on && <Quick it={it} />}
          {on && it.note && <div className="fg-el-note">{it.note}</div>}
          {it.settings && <div className="fg-el-actions">Display settings <SettingsButton settings={it.settings} /></div>}
        </div>
      )}
      {!open && on && <Quick it={it} />}
      {!open && on && it.note && <div className="fg-el-note">{it.note}</div>}
    </div>
  );
}

function ResRow({ r }: { r: Resource }) {
  const s = useResource(r, false);
  return <tr data-status={s.status}><td><i className="fg-dot" />{r.label}</td><td>{statusText(r)}</td></tr>;
}

// the settings object can arrive later (e.g. once a layer is mounted): keep hooks stable
function Quick({ it }: { it: ElementItem }) {
  return it.settings && it.quick ? <QuickBody key={it.settings.id} it={it} settings={it.settings} /> : null;
}
function QuickBody({ it, settings }: { it: ElementItem; settings: Settings<any> }) {
  const v: Record<string, any> = useSettings(settings);
  const qs = typeof it.quick === "function" ? it.quick() : it.quick ?? [];
  if (!qs.length) return null;
  return (
    <div className="fg-el-quick">
      {qs.map((q) => (
        <label key={q.key} className={`fg-chip${v[q.key] ? " on" : ""}`} title={q.hint}>
          <input type="checkbox" checked={!!v[q.key]} onChange={(e) => settings.set(q.key, e.target.checked)} />{q.label}
        </label>
      ))}
    </div>
  );
}

/** An on/off switch. */
export function Switch({ on, onChange, disabled, title, label }: { on: boolean; onChange: (on: boolean) => void; disabled?: boolean; title?: string; label?: ReactNode }) {
  const sw = <button type="button" role="switch" aria-checked={on} className={`fg-switch${on ? " on" : ""}`} disabled={disabled} title={title} onClick={() => onChange(!on)} />;
  return label ? <label className="fg-switch-label">{sw}<span>{label}</span></label> : sw;
}
