// The gallery shell: a sidebar of views grouped by package, the chosen view, and its source. Each
// view is a file in views/ exporting `meta` and a default component; the code shown beside it is
// that file, so it is exactly what runs. The route is the URL hash (#/timeline).
import { Component, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { useClock, tok } from "@figlets/lib1/core";
import { SplitPane, ThemeToggle, Icon, useDomTips } from "@figlets/lib1/layout";
import "./gallery.css";

export type ViewMeta = {
  title: string;
  /** the package it shows (sidebar group) */
  pkg: string;
  /** one or two sentences: what it is and what to try */
  blurb: string;
  /** reads real data from DANDI (shown with a "live data" badge) */
  live?: boolean;
};
type ViewModule = { meta: ViewMeta; default: ComponentType };

const mods = import.meta.glob<ViewModule>("./views/*.tsx", { eager: true });
const srcs = import.meta.glob<string>("./views/*.tsx", { eager: true, query: "?raw", import: "default" });
const VIEWS = Object.keys(mods).sort().map((path) => ({
  id: path.match(/\/\d+-(.+)\.tsx$/)![1], file: path.slice(2), ...mods[path].meta, View: mods[path].default, src: srcs[path],
}));
const GROUPS = [...new Set(VIEWS.map((v) => v.pkg))];
/** [path, label, what it is] */
const EXAMPLES = [
  ["ibl-session/", "IBL session", "One session of the IBL Brain-Wide Map: the task on the rig, the brain with probes and units, the probe view, video, the trial analysis"],
  ["ibl-session/study.html", "IBL study", "Every summarised session of the IBL Brain-Wide Map: which regions are selective for the stimulus, choice, feedback and block, how that varies between sessions, links back to each session"],
  ["amygdala-sleep/", "Amygdala and sleep", "A complete app built from these pieces"],
  ["auditory-cortex/", "Auditory cortex", "A session of DANDI:000986: tones on a head-fixed rig, pupil and running, units, the trial analysis by frequency and state"],
  ["auditory-cortex/study.html", "Auditory study", "Every summarised session of DANDI:000986: tone-evoked, tuned and arousal- or running-modulated units, frequency tuning at each arousal level, how that varies between sessions"], ["units-dashboard/", "Units dashboard", "A complete app built from these pieces"],
];

const routeId = () => location.hash.replace(/^#\/?/, "") || VIEWS[0].id;

export function App() {
  useDomTips();
  const clock = useClock();
  const [id, setId] = useState(routeId);
  const [code, setCode] = useState(() => { try { return localStorage.getItem("gallery-code") !== "0"; } catch { return true; } });
  useEffect(() => { const f = () => setId(routeId()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { clock.pause(); }, [id]);   // each view starts paused
  useEffect(() => { try { localStorage.setItem("gallery-code", code ? "1" : "0"); } catch { /* none */ } }, [code]);
  const v = VIEWS.find((x) => x.id === id) ?? VIEWS[0];
  useEffect(() => { document.title = `${v.title} · figlets gallery`; }, [v]);
  const demo = useMemo(() => <div className="g-demo" key={v.id}><Boundary><v.View /></Boundary></div>, [v]);
  const narrow = useNarrow();

  return (
    <div className="g-app">
      <nav className="g-nav">
        <a className="g-brand" href="#/">figlets</a>
        <p className="g-tag">Little figures for neuroscience data: synchronized, interactive views read straight from DANDI. Each page here is one building block, with its code.</p>
        <div className="g-group">
          <div className="g-pkg">Full examples</div>
          {/* the gallery is the site's front page; each full example is in a subfolder beside it */}
          {EXAMPLES.map(([path, label, about]) => <a key={path} className="ext" href={`./${path}`} title={about}>{label}<Icon name="out" size={12} /></a>)}
        </div>
        {GROUPS.map((g) => (
          <div key={g} className="g-group">
            <div className="g-pkg">{g}</div>
            {VIEWS.filter((x) => x.pkg === g).map((x) => (
              <a key={x.id} href={`#/${x.id}`} className={x.id === v.id ? "on" : ""} aria-current={x.id === v.id ? "page" : undefined}>
                {x.title}{x.live && <span className="g-live" title="reads real data from DANDI">DANDI</span>}
              </a>
            ))}
          </div>
        ))}
        <div className="g-nav-ft"><ThemeToggle /></div>
      </nav>
      <main className="g-main">
        <header className="g-head">
          <div className="g-head-text">
            <h1>{v.title}</h1>
            <p>{v.blurb}</p>
            <div className="g-meta"><code>@figlets/lib1/{v.pkg}</code>{v.live && <span>Reads real data from DANDI</span>}</div>
          </div>
          <div className="g-seg" role="group" aria-label="Show">
            <button className={code ? "" : "on"} aria-pressed={!code} onClick={() => setCode(false)}>Figure</button>
            <button className={code ? "on" : ""} aria-pressed={code} onClick={() => setCode(true)} title="Show the code of this view beside it">Figure and code</button>
          </div>
        </header>
        <div className="g-body">
          {code ? (
            <SplitPane key={String(narrow)} direction={narrow ? "column" : "row"} sizes={narrow ? [0.65, 0.35] : [0.6, 0.4]} storageKey={narrow ? "gallery-split-n" : "gallery-split"}>
              <div className="g-stage">{demo}</div>
              <Source file={v.file} src={v.src} />
            </SplitPane>
          ) : <div className="g-stage">{demo}</div>}
        </div>
      </main>
    </div>
  );
}

/** true on narrow screens (the code goes under the demo instead of beside it) */
function useNarrow() {
  const q = "(max-width: 1000px)";
  const [n, setN] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), f = () => setN(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return n;
}

/** The view's source, with comments and strings lightly coloured. */
function Source({ file, src }: { file: string; src: string }) {
  const html = useMemo(() => highlight(src), [src]);
  return (
    <div className="g-src">
      <div className="g-src-hd">examples/gallery/src/{file}</div>
      <pre dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
function highlight(src: string) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // one pass over comments, strings and keywords, so markup is never re-matched
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(import|from|export|default|const|let|function|return|new|if|else|for|of|type|async|await)\b/g;
  let out = "", last = 0;
  for (let m: RegExpExecArray | null; (m = re.exec(src)); ) {
    out += esc(src.slice(last, m.index));
    out += `<span class="${m[1] ? "c" : m[2] ? "s" : "k"}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(src.slice(last));
}

/** a view that throws shows its error instead of taking the gallery down */
class Boundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() { return this.state.error ? <div className="g-note" style={{ color: tok("bad") }}>This view failed: {this.state.error.message}</div> : this.props.children; }
}
