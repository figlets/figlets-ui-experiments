// The page frame most figlets apps share, so they read the same way: a top bar (where you are, a line
// of facts, a few actions), an optional rail on the left (what can be shown), the main area, and an
// optional inspector on the right (details of what's selected). Plus the small pieces those use:
// menus, key hints, an empty state, a list of data with its load state, and the theme switch.
//
//   <AppFrame
//     top={<TopBar crumbs={[{ label: "IBL Brain-Wide Map", href: "study.html" }, { label: "sub-UCLA035", picker }]} facts={["churchlandlab", "2022-02-24", "95 min"]} actions={…} />}
//     rail={<Rail><ShowMore … /><DataStatus title="Session data" resources={…} /></Rail>}
//     inspector={<Inspector tabs={[…]} footer={<UnitDetails …/>} />}
//   >{main}</AppFrame>
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useResource, useTheme, setTheme, type Resource } from "../core/index";
import { SplitPane } from "./components";

type Box = { className?: string; style?: CSSProperties };
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** The whole page: top bar, rail, main, inspector (split, sizes remembered under `storageKey`). */
export function AppFrame({ top, banner, rail, inspector, inspectorSize = 0.36, storageKey = "app", contained = false, children, className, style }: Box & {
  top?: ReactNode; banner?: ReactNode; rail?: ReactNode; inspector?: ReactNode; inspectorSize?: number; storageKey?: string;
  /** fill its container instead of the window (e.g. inside a gallery or a page) */
  contained?: boolean; children: ReactNode;
}) {
  return (
    <div className={cx("fg-frame", contained && "contained", className)} style={style}>
      {top}
      {banner && <div className="fg-frame-banner">{banner}</div>}
      <div className={cx("fg-frame-body", rail ? "with-rail" : "")}>
        {rail}
        <div className="fg-frame-main">
          {inspector
            ? <SplitPane direction="row" sizes={[1 - inspectorSize, inspectorSize]} storageKey={`${storageKey}-inspector`}>
                <div className="fg-frame-center">{children}</div>
                {inspector}
              </SplitPane>
            : <div className="fg-frame-center">{children}</div>}
        </div>
      </div>
    </div>
  );
}

export type Crumb = { label: ReactNode; href?: string; title?: string; sub?: ReactNode; picker?: ReactNode };

/**
 * Where you are and what you can do: crumbs (the last is the page's title, in the serif; give it a
 * `picker`, e.g. a <select>, to switch to another), a line of facts, and actions on the right.
 */
export function TopBar({ crumbs, facts, factsTitle, actions, className, style }: Box & {
  crumbs: Crumb[]; facts?: ReactNode[]; factsTitle?: string; actions?: ReactNode;
}) {
  return (
    <header className={cx("fg-top", className)} style={style}>
      <div className="fg-crumbs">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          const body = <>{c.label}{c.sub && <span className="fg-crumb-sub">{c.sub}</span>}</>;
          return (
            <span key={i} className="fg-crumb-wrap">
              {i > 0 && <span className="fg-crumb-sep">/</span>}
              {c.picker ? <label className={cx("fg-crumb picker", last && "last")} title={c.title}>{body}{c.picker}</label>
                : c.href ? <a className={cx("fg-crumb", last && "last")} href={c.href} title={c.title}>{body}</a>
                : <span className={cx("fg-crumb", last && "last")} title={c.title}>{body}</span>}
            </span>
          );
        })}
      </div>
      <div className="fg-facts" title={factsTitle}>{(facts ?? []).filter(Boolean).map((f, i) => <span key={i}>{f}</span>)}</div>
      <nav className="fg-top-actions">{actions}</nav>
    </header>
  );
}

/** The left column: sections stacked, the body scrolls, `footer` stays at the bottom. */
export function Rail({ children, footer, width, className, style }: Box & { children: ReactNode; footer?: ReactNode; width?: number }) {
  return (
    <aside className={cx("fg-rail", className)} style={{ ...(width ? { width, flexBasis: width } : null), ...style }}>
      <div className="fg-rail-body">{children}</div>
      {footer && <div className="fg-rail-ft">{footer}</div>}
    </aside>
  );
}

/** A button with a menu below it; closes on outside click or Escape. `children` may take `close`. */
export function Menu({ label, title, children, align = "right", className }: {
  label: ReactNode; title?: string; children: ReactNode | ((close: () => void) => ReactNode); align?: "left" | "right"; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("pointerdown", down); addEventListener("keydown", key);
    return () => { removeEventListener("pointerdown", down); removeEventListener("keydown", key); };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div ref={box} className={cx("fg-menu", open && "open", className)}>
      <button className="fg-btn ghost" title={title} aria-expanded={open} onClick={() => setOpen(!open)}>{label}</button>
      {open && <div className={cx("fg-menu-panel", align)}>{typeof children === "function" ? children(close) : children}</div>}
    </div>
  );
}

/** A row in a Menu: a link (or button) with a line of detail. */
export function MenuItem({ href, onClick, children, detail, title }: { href?: string; onClick?: () => void; children: ReactNode; detail?: ReactNode; title?: string }) {
  const body = <>{children}{detail && <span className="fg-menu-detail">{detail}</span>}</>;
  return href ? <a className="fg-menu-item" href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener" title={title}>{body}</a>
    : <button className="fg-menu-item" onClick={onClick} title={title}>{body}</button>;
}

/** Every key the page answers to, as a list (put it in a Menu labelled "?"). */
export function KeyHints({ keys, note }: { keys: [string, string][]; note?: ReactNode }) {
  return (
    <div className="fg-keys">
      <div className="fg-menu-hd">Keyboard</div>
      {keys.map(([k, what]) => <div key={k} className="fg-key"><kbd>{k}</kbd><span>{what}</span></div>)}
      {note && <div className="fg-menu-note">{note}</div>}
    </div>
  );
}

/** Light / dark. */
export function ThemeToggle() {
  const t = useTheme();
  return <button className="fg-btn ghost fg-theme-btn" title={`Switch to the ${t === "dark" ? "light" : "dark"} theme`} onClick={() => setTheme(t === "dark" ? "light" : "dark")}>
    {t === "dark" ? "Light" : "Dark"}
  </button>;
}

/** What a panel shows when it has nothing yet: a title, a sentence, an action and a small note. */
export function EmptyState({ title, children, action, note }: { title: ReactNode; children?: ReactNode; action?: ReactNode; note?: ReactNode }) {
  return (
    <div className="fg-empty">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
      {note && <p className="fg-empty-note">{note}</p>}
    </div>
  );
}

/** Data and its load state, one quiet row each (e.g. what a session always loads). */
export function DataStatus({ title, resources, extra }: { title?: ReactNode; resources: Resource[]; extra?: ReactNode }) {
  return (
    <div className="fg-datastatus">
      {title && <div className="fg-el-group-hd">{title}</div>}
      {resources.map((r) => <StatusRow key={r.id} r={r} />)}
      {extra && <div className="fg-datastatus-extra">{extra}</div>}
    </div>
  );
}
function StatusRow({ r }: { r: Resource }) {
  const s = useResource(r, false);
  const right = s.status === "loading" ? `${Math.round((s.progress ?? 0) * 100)}%` : s.status === "ready" ? "" : s.status === "absent" ? "absent" : s.status === "idle" ? "" : s.status;
  const tip = s.status === "error" ? s.error : s.status === "absent" ? r.absentNote ?? "not in this dataset" : r.detail ?? s.status;
  return <div className="fg-status-row" data-status={s.status} title={tip}><i className="fg-dot" /><span>{r.label}</span><span className="fg-faint">{right}</span></div>;
}

export type InspectorTab = { id: string; label: ReactNode; count?: ReactNode; content: ReactNode };

/**
 * The right column: tabs on top (one at a time, so none is squeezed), `actions` beside them, and
 * an optional `footer` pane that stays visible under every tab (e.g. the focused item's details).
 */
export function Inspector({ tabs, tab, onTab, actions, footer, footerTitle, footerHint, storageKey = "inspector", className, style }: Box & {
  tabs: InspectorTab[]; tab?: string; onTab?: (id: string) => void; actions?: ReactNode;
  footer?: ReactNode; footerTitle?: ReactNode; footerHint?: ReactNode; storageKey?: string;
}) {
  const [own, setOwn] = useState(tabs[0]?.id);
  const cur = tab ?? own, t = tabs.find((x) => x.id === cur) ?? tabs[0];
  const pick = (id: string) => { setOwn(id); onTab?.(id); };
  const body = <div className="fg-pane">{t?.content}</div>;
  return (
    <section className={cx("fg-inspector", className)} style={style}>
      <div className="fg-inspector-tabs" role="tablist">
        {tabs.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === t?.id} className={cx("fg-itab", x.id === t?.id && "on")} onClick={() => pick(x.id)}>
            {x.label}{x.count != null && <span className="fg-count">{x.count}</span>}
          </button>
        ))}
        <span className="fg-fill" />
        {actions}
      </div>
      <div className="fg-inspector-body">
        {footer ? (
          <SplitPane direction="column" sizes={[0.58, 0.42]} storageKey={`${storageKey}-${t?.id}`}>
            {body}
            <div className="fg-pane">
              {(footerTitle || footerHint) && <div className="fg-pane-hd"><span className="fg-eyebrow">{footerTitle}</span><span className="fg-faint">{footerHint}</span></div>}
              <div className="fg-pane-body">{footer}</div>
            </div>
          </SplitPane>
        ) : body}
      </div>
    </section>
  );
}

/** A whole page while the data opens, or when it can't: what it is, what's happening, and (on error) `children`, e.g. a way on. */
export function OpeningPage({ kicker, error, message, children }: { kicker?: ReactNode; error?: string | null; message?: ReactNode; children?: ReactNode }) {
  return (
    <div className="fg-opening">
      {kicker && <div className="fg-eyebrow">{kicker}</div>}
      {error
        ? <><h1>Could not open this</h1><p className="fg-mono fg-dim">{error}</p>{children}</>
        : <><h1>Opening</h1><p className="fg-dim">{message ?? "Reading the file's index straight from the archive. Nothing else loads until you ask for it."}</p><div className="fg-indet"><i /></div></>}
    </div>
  );
}

/**
 * A scrolling dashboard page (for overviews of a whole dataset: panels in a grid, a page per file):
 * a masthead with a kicker, the title in the serif, a line of facts and links, optional crumbs, the
 * content, and a footer. The frame above is for one session's workspace; this is for reading.
 */
export function DashboardPage({ kicker, title, facts, links, actions, crumbs, footer, children, className, style }: Box & {
  kicker?: ReactNode; title: ReactNode; facts?: ReactNode[]; links?: { label: ReactNode; href: string; title?: string }[]; actions?: ReactNode;
  crumbs?: ReactNode; footer?: ReactNode; children: ReactNode;
}) {
  return (
    <div className={cx("fg-dash", className)} style={style}>
      <header className="fg-dash-head">
        <div className="fg-dash-titles">
          {kicker && <div className="fg-dash-kicker">{kicker}</div>}
          <h1>{title}</h1>
          {(facts?.length || links?.length) ? (
            <div className="fg-dash-facts">
              {(facts ?? []).filter(Boolean).map((f, i) => <span key={`f${i}`}>{f}</span>)}
              {(links ?? []).map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer" title={l.title}>{l.label}<span aria-hidden> ↗</span></a>)}
            </div>
          ) : null}
        </div>
        {actions && <div className="fg-dash-actions">{actions}</div>}
      </header>
      {crumbs && <nav className="fg-dash-crumbs">{crumbs}</nav>}
      <main className="fg-dash-main">{children}</main>
      {footer && <footer className="fg-dash-foot">{footer}</footer>}
    </div>
  );
}
