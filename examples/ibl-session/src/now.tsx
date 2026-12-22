// Where the session is, for the transport bar: the trial (its stimulus side and contrast, then its
// outcome once feedback has come), or the passive phase. And stepping from trial to trial.
import { fmtTime, useTime } from "@figlets/lib1/core";
import { COLORS } from "./lanes";
import type { IblSession } from "./data";

export function Now({ S }: { S: IblSession }) {
  const t = useTime(8);
  const ep = S.epochs.ready ? S.epochs.at(t) : -1, phase = ep >= 0 ? S.epochs.cols.type[ep] : "";
  if (phase === "spontaneousActivity") return <><span className="tag">Passive</span>spontaneous activity</>;
  if (phase === "taskReplay") return <><span className="tag">Passive</span>task replay</>;
  if (!S.trials.ready) return <span className="fg-faint">loading trials…</span>;
  const T = S.trials, c = T.cols, i = T.last(t);
  if (i < 0) return <span className="fg-dim">Task starts at {fmtTime(T.start[0], 1)}</span>;
  const left = c.side[i] < 0, done = t >= c.feedback[i];
  return <>
    <span className="tag">Trial</span><b className="num">{i + 1}</b><span className="fg-faint num hide-narrow">/{T.length}</span>
    <span className="sep" />
    <span style={{ color: left ? COLORS.left : COLORS.right }}>{left ? "left" : "right"}</span>
    <span className="fg-dim num">{Math.round(c.contrast[i] * 1000) / 10}%</span>
    <span className="sep" />
    {done ? <span style={{ color: c.rewarded[i] ? COLORS.correct : COLORS.error }}>{c.rewarded[i] ? "correct" : "error"}</span> : <span className="fg-faint">waiting</span>}
  </>;
}

/** to the previous / next trial, parked 0.5 s before its start */
export function gotoTrial(S: IblSession, clock: { t: number; seek(t: number): void }, d: number) {
  if (!S.trials.ready) return;
  const T = S.trials;
  const i = Math.max(0, Math.min(T.length - 1, T.last(clock.t + 0.6) + d));
  clock.seek(T.start[i] - 0.5);
}
