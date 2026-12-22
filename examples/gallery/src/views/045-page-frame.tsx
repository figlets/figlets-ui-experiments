// The page frame figlets apps share, so every dashboard reads the same way: a TopBar (where you are,
// with a picker on the last crumb; a line of facts; a few actions in Menus), a Rail of things that can
// be switched on (ShowMore, grouped) and the data's load state (DataStatus), the main view (here a
// timeline under a Transport that says where the session is), and an Inspector (tabs, with a footer
// pane that stays under every tab). `contained` keeps it inside this box; apps leave it off.
import { useMemo, useState } from "react";
import { fmtTime, useClock, useTime, useResource, tok } from "@figlets/lib1/core";
import { AppFrame, TopBar, Rail, ShowMore, DataStatus, Inspector, EmptyState, Menu, MenuItem, KeyHints, ThemeToggle, createElements, useElement, setElement } from "@figlets/lib1/layout";
import { Timeline, Transport, intervalsLane, eventsLane, seriesLane } from "@figlets/lib1/timeline";
import { useSynthRange, trials, licks, pupil, stimOn } from "../synth";

export const meta = { title: "Page frame", pkg: "layout", blurb: "The frame every figlets app uses: top bar, a rail of layers to switch on, the main view with a transport that says where you are, and an inspector. Switch Licks or Pupil on, step through trials with the arrows, try the tabs." };

const els = createElements({ licks: true, pupil: false, units: false });

export default function PageFrameView() {
  useSynthRange();
  const clock = useClock();
  const licksOn = useElement(els, "licks"), pupilOn = useElement(els, "pupil"), unitsOn = useElement(els, "units");
  const [tab, setTab] = useState("units");
  const lanes = useMemo(() => [
    intervalsLane("trials", "Trials", trials, { height: 22, overviewHeight: 14, color: (i) => (trials.cols.correct[i] ? tok("good") : tok("bad")) }),
    eventsLane("stim", "Stimulus", stimOn, { color: tok("accent"), height: 12, overviewHeight: 0 }),
    ...(licksOn ? [eventsLane("licks", "Licks", licks, { color: tok("data-9"), height: 14, overviewHeight: 8 })] : []),
    ...(pupilOn ? [seriesLane("pupil", "Pupil", pupil, { color: tok("data-7"), height: 30, overviewHeight: 12 })] : []),
  ], [licksOn, pupilOn]);
  const step = (d: -1 | 1) => {
    if (!trials.ready) return;
    const i = Math.max(0, Math.min(trials.length - 1, trials.last(clock.t + 0.6) + d));
    clock.seek(trials.start[i] - 0.5);
  };
  return (
    <AppFrame contained storageKey="gallery-frame"
      top={<TopBar
        crumbs={[{ label: "Synthetic study", href: "#/page-frame" }, { label: "sub-001", sub: "a1b2c3d4", title: "Choose another session",
          picker: <select defaultValue="1" aria-label="Session"><option value="1">sub-001</option><option value="2">sub-002</option></select> }]}
        facts={["example lab", "2026-01-01", "10 min"]}
        actions={<>
          <Menu label="Sources"><div className="fg-menu-hd">This dataset elsewhere</div>
            <MenuItem href="https://dandiarchive.org" detail="the archive">DANDI</MenuItem>
            <MenuItem href="https://neurosift.app" detail="browse the NWB file">Neurosift</MenuItem>
          </Menu>
          <Menu label={<kbd>?</kbd>} title="Keyboard shortcuts"><KeyHints keys={[["Space", "play / pause"], ["[  ]", "slower / faster"], ["←  →", "previous / next trial"]]} /></Menu>
          <ThemeToggle />
        </>} />}
      rail={<Rail footer={<DataStatus title="Session data" resources={[trials, stimOn]} />}>
        <ShowMore elements={els} title="Layers" items={[
          { id: "licks", label: "Licks", group: "Behaviour", short: "from the video", size: "≈ 2 kB", resources: [licks], description: "Lick times, as a timeline lane." },
          { id: "pupil", label: "Pupil diameter", group: "Behaviour", short: "eye tracking", size: "≈ 70 kB", resources: [pupil], description: "Pupil size from eye tracking (synthetic here), as a timeline lane." },
          { id: "units", label: "Units", group: "Neural", short: "spike-sorted", size: "≈ 1 MB", description: "Every unit, listed in the inspector." },
        ]} />
      </Rail>}
      inspector={<Inspector tab={tab} onTab={setTab} footerTitle="Focused unit" footerHint="click a unit"
        footer={<p className="g-note" style={{ padding: 14 }}>The footer pane stays under every tab: details of what's selected.</p>}
        tabs={[
          { id: "units", label: "Units", count: unitsOn ? 12 : undefined, content: unitsOn
            ? <p className="g-note" style={{ padding: 14 }}>A units table goes here.</p>
            : <EmptyState title="No units loaded" action={<button className="fg-btn primary" onClick={() => setElement(els, "units", true)}>Load units</button>} note="An empty state says what will appear and what it costs.">
                Switch on Units to list them with their metrics.
              </EmptyState> },
          { id: "notes", label: "Notes", content: <p className="g-note" style={{ padding: 14 }}>Tabs show one thing at a time, so none is squeezed.</p> },
        ]} />}>
      <div className="fg-view-dock" style={{ borderTop: "none" }}>
        <Transport now={<Now />} onStep={step} stepKeys />
        <div className="fg-timeline-box"><Timeline lanes={lanes} span={30} /></div>
      </div>
    </AppFrame>
  );
}

/** where the session is: the current trial, its side and outcome */
function Now() {
  const t = useTime(8), st = useResource(trials);
  if (!st.ready) return <span className="fg-faint">loading trials…</span>;
  const i = trials.last(t);
  if (i < 0) return <span className="fg-dim">Task starts at {fmtTime(trials.start[0], 1)}</span>;
  const c = trials.cols, done = t >= c.feedback[i];
  return <>
    <span className="tag">Trial</span><b className="num">{i + 1}</b><span className="fg-faint num hide-narrow">/{trials.length}</span>
    <span className="sep" /><span style={{ color: c.side[i] < 0 ? tok("left") : tok("right") }}>{c.side[i] < 0 ? "left" : "right"}</span>
    <span className="fg-dim num">{c.contrast[i] * 100}%</span><span className="sep" />
    {done ? <span style={{ color: c.correct[i] ? tok("good") : tok("bad") }}>{c.correct[i] ? "correct" : "error"}</span> : <span className="fg-faint">waiting</span>}
  </>;
}
