// React wrappers: <Timeline lanes={…} /> (whole-session overview + zoomable detail, drawn on a canvas
// each frame from the shared clock) and <Transport /> (play/pause, time, speed, plus a slot for sound
// and other buttons).
import { Icon } from "../layout/icons";
import { useEffect, useRef, type ReactNode } from "react";
import { fmtTime, useClock, useClockFrame, useClockState, useTime } from "../core/index";
import { TimelineView, type Lane } from "./timeline-view";
import "./timeline.css";

export function Timeline({ lanes, span, className, style }: { lanes: Lane[]; /** initial detail span (s) */ span?: number; className?: string; style?: React.CSSProperties }) {
  const clock = useClock(), box = useRef<HTMLDivElement>(null), view = useRef<TimelineView | null>(null);
  useEffect(() => {
    const v = new TimelineView(clock, box.current!);
    if (span) v.span = span;
    v.reveal();                     // start at the playhead (the app may have seeked before mounting)
    view.current = v;
    return () => { v.dispose(); view.current = null; };
  }, [clock]);
  useEffect(() => {
    view.current?.setLanes(lanes);
    // a lane on screen wants its data: start loading it (idempotent; streamed resources fetch their index only)
    for (const l of lanes) if (!l.hidden) for (const r of l.resources ?? []) if (r.state.status === "idle") r.load().catch(() => {});
  }, [lanes]);
  useClockFrame(() => view.current?.draw(), 50);
  return <div ref={box} className={className} style={style} />;
}

export const RATES = [0.01, 0.03, 0.1, 0.25, 0.5, 1, 2, 4, 8, 16, 32, 64];
const nearest = (r: number) => RATES.reduce((a, b) => (Math.abs(Math.log(b / r)) < Math.abs(Math.log(a / r)) ? b : a));

/**
 * Play/pause (Space), the time, and the speed ([ and ]) on the left; `now` in the middle (where the
 * session is: "Trial 6/748 · left 25% · correct", a phase…) between ‹ › buttons when `onStep` is given
 * (e.g. previous/next trial; ← → too when `stepKeys`); `children` on the right (e.g. the sound button
 * from @figlets/lib1/audio). Without `now` the bar keeps its old compact form.
 */
export function Transport({ children, keys = true, now, onStep, stepTitle = ["Previous trial (←)", "Next trial (→)"], stepKeys = false }: {
  children?: ReactNode; keys?: boolean; now?: ReactNode; onStep?: (d: -1 | 1) => void; stepTitle?: [string, string]; stepKeys?: boolean;
}) {
  const clock = useClock(), st = useClockState(), t = useTime(15);
  useEffect(() => {
    if (!keys) return;
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input,select,textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Space") { e.preventDefault(); clock.toggle(); }
      else if (e.key === "]" || e.key === "[") { const i = RATES.indexOf(nearest(clock.rate)) + (e.key === "]" ? 1 : -1); clock.setRate(RATES[Math.max(0, Math.min(RATES.length - 1, i))]); }
      else if (stepKeys && onStep && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); onStep(e.key === "ArrowRight" ? 1 : -1); }
    };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, [clock, keys, onStep, stepKeys]);
  return (
    <div className={`fg-transport${st.stalled ? " stalled" : ""}${now !== undefined || onStep ? " wide" : ""}`}>
      <div className="tp-left">
        <button className={`play${st.playing ? " playing" : ""}`} title="Play / pause (Space)" aria-label={st.playing ? "Pause" : "Play"} onClick={() => clock.toggle()}><Icon name={st.playing ? "pause" : "play"} size={15} /></button>
        <span className="time"><b>{fmtTime(t, 2)}</b><span className="total"> / {fmtTime(st.t1, 0)}</span></span>
        <select className="rate" title="Playback speed ([ and ])" value={nearest(st.rate)} onChange={(e) => clock.setRate(Number(e.target.value))}>
          {RATES.map((r) => <option key={r} value={r}>{r}×</option>)}
        </select>
      </div>
      <div className="tp-mid">
        {onStep && <button className="step prev" title={stepTitle[0]} aria-label={stepTitle[0]} onClick={() => onStep(-1)}><Icon name="prev" /></button>}
        {now !== undefined && <span className="now">{now}</span>}
        {onStep && <button className="step next" title={stepTitle[1]} aria-label={stepTitle[1]} onClick={() => onStep(1)}><Icon name="next" /></button>}
      </div>
      <div className="tp-right">{children}</div>
    </div>
  );
}
