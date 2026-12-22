// An IBL Brain-Wide Map session (DANDI:000409) as an explorable, sonified 3D scene: the rig with the
// mouse, its task and behaviour, the brain with probes and units, the probe view with raw voltage,
// the left-camera video, all on one clock. The page is the figlets frame: a top bar (header.tsx), a
// rail of layers to switch on, the stage over the transport and timeline, and an inspector for the
// units and the trial analysis. The dataset-specific parts live in data.ts (where things are),
// lanes.ts, rig-driver.ts, tips.ts and about.ts.
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useClock, useResource, categoricalColor } from "@figlets/lib1/core";
import { AppFrame, OpeningPage, Rail, ShowMore, DataStatus, Inspector, EmptyState, SplitPane, StageWithOverlays, SettingsButton, useDomTips, createElements, useElement, setElement, type TipAction, type ElementItem } from "@figlets/lib1/layout";
import { Timeline, Transport, type Lane } from "@figlets/lib1/timeline";
import { Scene3D, StageLayer, ViewButtons, VideoLayer, view, type Stage, type CameraView } from "@figlets/lib1/scene3d";
import { AudioBus, SoundButton } from "@figlets/lib1/audio";
import { HeadFixedRig, POS, type RigLayer } from "@figlets/lib1/apparatus";
import { UnitView, UnitsTable, UnitDetails, makeEphysLanes, useUnitView, ProbeView, probeViewFrame, Spikes3D, BrainLayer, ATLAS_URL, TrialPsth, TrialAnalysisPanel, type AlignEvents, type ProbeViewLayer } from "@figlets/lib1/ephys";
import { UploadKeyLink, type UploadTask } from "@figlets/lib1/derived-cache";
import { IblSession, DEFAULT_SESSION } from "./data";
import { makeLanes as iblLanes } from "./lanes";
import { iblRigDriver } from "./rig-driver";
import { iblDesign } from "./analysis";
import { Header } from "./header";
import { Now, gotoTrial } from "./now";
import { readStudyLink, StudyLinkBanner, useStudyLink } from "@figlets/lib1/study";

const params = new URL(location.href).searchParams;
const sessionId = params.get("session") ?? DEFAULT_SESSION;
// a link from the study view (study.html) asks for the trial analysis (a tab, a unit, a test): the
// page opens in its default state and a banner offers it (@figlets/lib1/study)
const link = readStudyLink(), linkTab = link.tab, linkTest = link.test ?? undefined;

const bus = new AudioBus();
for (const [id, label] of [["task", "Task sounds (cue, error, reward)"], ["stimulus", "Stimulus tone"], ["wheel", "Wheel"], ["licks", "Licks"], ["spikes", "Spikes"], ["raw", "Raw voltage"]]) bus.channel(id, label);
// nothing below is fetched until switched on (wheel and licks are small and on by default)
const elements = createElements({ wheel: true, licks: true, pupil: false, motion: false, video: false, brain: false, spikes: false, probeview: false, analysis: false });

export function App() {
  useDomTips();
  const S = useMemo(() => new IblSession(sessionId), []);
  const clock = useClock();
  Object.assign(((window as any).fg ??= {}), { S, clock, bus });   // for debugging from the console
  const [open, setOpen] = useState<"opening" | "ready" | string>("opening");
  useEffect(() => {
    S.open().then(async () => {
      clock.setRange(0, S.meta.duration);
      for (const r of [S.trials, S.epochs, S.replay, S.passiveGabor]) r.load();
      await S.trials.load();
      clock.seek(S.trials.length ? S.trials.start[0] - 0.5 : 0);   // half a second before the first trial
      setOpen("ready");
    }, (e) => setOpen(String(e?.message ?? e)));
  }, [S]);
  if (open !== "ready") return <OpeningPage kicker="IBL Brain-Wide Map · DANDI:000409" error={open === "opening" ? null : open}><p><a href="?">Open the default session</a></p></OpeningPage>;
  return <Main S={S} />;
}

function Main({ S }: { S: IblSession }) {
  const clock = useClock();
  const [stage, setStage] = useState<Stage | null>(null);
  const [rig, setRig] = useState<RigLayer | null>(null);
  const [pv, setPv] = useState<ProbeViewLayer | null>(null);
  const on = Object.fromEntries(["wheel", "licks", "pupil", "motion", "video", "brain", "spikes", "probeview", "analysis"].map((k) => [k, useElement(elements, k)])) as Record<string, boolean>;
  // the trial analysis: PSTHs of every unit split by the task's conditions (cached, or computed here)
  const design = useMemo(() => iblDesign(S), [S]);
  const psth = useMemo(() => new TrialPsth(S.ephys, async () => design), [S, design]);
  (window as any).fg.psth = psth;
  const [uploads, setUploads] = useState<UploadTask[]>([]);
  useEffect(() => { const add = (t: UploadTask) => setUploads((u) => [...u, t]); S.ephys.onUpload = add; psth.onUpload = add; }, [S, psth]);
  useEffect(() => { if (on.analysis) setElement(elements, "spikes", true); }, [on.analysis]);

  // the brain lives as long as the page: it colours units by region even while hidden
  const brain = useMemo(() => new BrainLayer(S.ephys.probes, ATLAS_URL, {}), [S]);
  const units = useMemo(() => new UnitView(S.ephys.units, (acr) => brain.regionColor(acr) ?? categoricalColor(acr), () => S.h5, S.ephys.schema), [S, brain]);
  useUnitView(units);
  useEffect(() => { const off = S.ephys.units.onChange(() => { if (S.ephys.units.ready) brain.atlas.ready().then(() => units.recompute()); }); return () => { off(); }; }, [S, brain, units]);
  useEffect(() => { if (on.spikes) S.ephys.units.load(); }, [on.spikes]);
  const spikes = useResource(S.ephys.spikes, false);
  const video = useMemo(() => new VideoLayer("videoLeft", "Left camera", () => S.assetUrl("videoLeft"), S.camTimes, POS.leftCam, new THREE.Vector3(-17, 3.5, -2), 14), [S]);
  const driver = useMemo(() => iblRigDriver(S), [S]);
  const [probeViewEver, setProbeViewEver] = useState(false);
  useEffect(() => { if (on.probeview) setProbeViewEver(true); }, [on.probeview]);

  const lanes = useMemo(() => {
    const all = iblLanes(S); all.forEach((l, i) => (l.order = i * 10));
    const pick = (id: string) => all.find((l) => l.id === id)!;
    const out: Lane[] = ["phases", "block", "trials", "passive"].map(pick);
    for (const id of ["wheel", "licks", "pupil", "motion"]) if (on[id]) out.push(pick(id));
    if (on.spikes && spikes.ready) { const ls = makeEphysLanes(S.ephys, units, (u) => units.focus(u)); ls.forEach((l) => (l.order = pick("trials").order! + 5)); out.push(...ls); }
    return out;
  }, [S, units, on.wheel, on.licks, on.pupil, on.motion, on.spikes, spikes.ready]);

  // a view that shows a layer which is off switches it on (its own effect then flies there)
  const needs = (id: string) => () => { if (elements.get()[id]) return; setElement(elements, id, true); return true; };
  const views = useMemo<CameraView[]>(() => [
    { ...(on.brain ? view([32, 19, 44], [-1, 5.5, -3], "Rig and brain") : view([30, 16, 34], [-3, -1, -4], "Rig overview")), short: on.brain ? "Rig + brain" : "Rig" },
    { ...view([5.5, 1.6, -6.5], [0, -0.3, -0.8], "Face, paws and spout"), short: "Face" },
    { ...view([0, 1.6, 0.6], [0, 1.2, -11], "The mouse's view of the screen"), short: "Screen" },
    { ...view([-21, 5, 18.5], [-17, 3.5, -2], "Left camera video"), short: "Camera", ...(S.assets.videoLeft && !on.video ? { onPick: needs("video"), hint: "switches on the video" } : null) },
    { label: "Brain, probes and units", short: "Brain", get pos() { return brain.center().add(new THREE.Vector3(19, 7, 8)); }, get target() { return brain.center(); }, ...(!on.brain ? { onPick: needs("brain"), hint: "switches on the brain" } : null) },
    { label: "Probe view", short: "Probes", get pos() { return pv ? probeViewFrame(pv).pos : new THREE.Vector3(60, 14, 20); }, get target() { return pv ? probeViewFrame(pv).target : new THREE.Vector3(38, 6, -8); }, ...(!on.probeview ? { onPick: needs("probeview"), hint: "switches on the probe view" } : null) },
  ], [on.brain, on.video, on.probeview, brain, pv, S]);
  const fly = (i: number) => { const v = views[i]; stage?.flyTo(v.pos, v.target, 1.6); };
  // "Raw voltage here" (trial rasters): pause at 0.1× and show the probe view with the raw voltage at the playhead
  const [wantRaw, setWantRaw] = useState(0);
  const showRaw = () => { clock.pause(); clock.setRate(0.1); setElement(elements, "probeview", true); setWantRaw((x) => x + 1); };
  useEffect(() => { if (!wantRaw || !pv) return; pv.settings.set("showRaw", true); const h = setTimeout(() => fly(5), 400); return () => clearTimeout(h); }, [wantRaw, pv]);
  useEffect(() => { if (on.brain) fly(0); }, [on.brain]);
  // what a study-view link asked for: the unit focused and the units coloured (then shown in the brain) as the data arrives
  const fromStudy = useStudyLink(link, { ephys: S.ephys, view: units, psth, analysisOn: on.analysis, onColoured: () => { setElement(elements, "brain", true); setTimeout(() => fly(4), 700); } });
  useEffect(() => { if (on.video) fly(3); }, [on.video]);
  useEffect(() => { if (on.probeview && pv) { const h = setTimeout(() => fly(5), 600); return () => clearTimeout(h); } }, [on.probeview, pv]);

  // clicking a rig part offers the matching element
  useEffect(() => {
    if (!rig) return;
    const toggle = (id: string, show: string, hide: string): TipAction[] => [{ label: elements.get()[id] ? hide : show, run: () => setElement(elements, id, !elements.get()[id]) }];
    rig.actionsFor = (part) => {
      if (part === "leftCam") return S.assets.videoLeft ? toggle("video", "Show its video", "Hide its video") : [];
      if (part === "mouse") return [...toggle("brain", "Show the brain & probes", "Hide the brain"), ...(elements.get().spikes ? [] : [{ label: "Show spikes", run: () => setElement(elements, "spikes", true) }])];
      if (part === "wheel") return toggle("wheel", "Load the wheel movement", "Hide the wheel lane");
      if (part === "eye") return toggle("pupil", "Load pupil diameter", "Hide pupil diameter");
      if (part === "mouth") return toggle("licks", "Show licks", "Hide licks");
      return [];
    };
  }, [rig, S]);

  /** buttons in a unit's info (brain point, probe-view circle) */
  const unitActions = (u: number): TipAction[] => [{ label: "Open in the Units panel", run: () => { setElement(elements, "spikes", true); units.focus(u); } }];
  const alignTo: AlignEvents[] = useMemo(() => {
    const col = (k: "stimOn" | "goCue" | "moveOnset" | "feedback", keep?: (i: number) => boolean) => () => {
      if (!S.trials.ready) return null;
      const c = S.trials.cols; return Float64Array.from(Array.from(c[k]).filter((t, i) => t === t && (!keep || keep(i)))).sort();
    };
    const load = () => S.trials.load();
    return [
      { id: "stimOn", label: "Stimulus onset", times: col("stimOn"), load },
      { id: "move", label: "Movement onset", times: col("moveOnset"), load },
      { id: "reward", label: "Feedback: correct (reward)", times: col("feedback", (i) => !!S.trials.cols.rewarded[i]), load },
      { id: "error", label: "Feedback: error (noise)", times: col("feedback", (i) => !S.trials.cols.rewarded[i]), load },
      { id: "licks", label: "Licks", times: () => (S.licks.ready ? S.licks.times : null), load: () => S.licks.load() },
    ];
  }, [S]);
  const resourcesOf: Record<string, any[]> = { wheel: [S.wheel, S.wheelMoves], licks: [S.licks], pupil: [S.camTimes, S.pupil], motion: [S.camTimes, S.motion], video: video.resources, brain: [S.ephys.probes], spikes: [S.ephys.units, S.ephys.spikes], probeview: [S.ephys.probes], analysis: [S.ephys.spikes, S.ephys.units, psth] };
  const unitsState = useResource(S.ephys.units, false);
  const [tab, setTab] = useState(linkTab ? "analysis" : "units");
  useEffect(() => { if (on.analysis) setTab("analysis"); }, [on.analysis]);
  const showInBrain = (u: number) => { setElement(elements, "brain", true); setTimeout(() => { const p = brainUnitWorld(S, brain, u); if (p) stage?.flyTo(p.clone().add(new THREE.Vector3(6, 3, 8)), p); }, 300); };

  return (
    <AppFrame storageKey="ibl"
      top={<Header S={S} sessionId={sessionId} />}
      banner={fromStudy.banner ? <StudyLinkBanner link={link} design={design} onOpen={() => { fromStudy.close(); setElement(elements, "analysis", true); }} onDismiss={fromStudy.dismiss} /> : undefined}
      rail={<Rail footer={<DataStatus title="Session data" resources={[S.trials, S.epochs, S.replay, S.passiveGabor, ...uploads]}
          extra={<UploadKeyLink onSaved={() => { S.ephys.retryDerived(); psth.retry(); }} />} />}>
        <ShowMore elements={elements} title="Layers" items={layerItems(S, resourcesOf, units, pv)} />
      </Rail>}
      inspector={on.spikes
        ? <Inspector tab={tab} onTab={setTab} storageKey="ibl-inspector"
            actions={tab === "units" ? <SettingsButton settings={units.settings} /> : undefined}
            footerTitle="Focused unit" footerHint="click a unit anywhere"
            footer={<UnitDetails view={units} ephys={S.ephys} alignTo={alignTo} design={design} onShowInScene={(u) => showInBrain(u.index)} />}
            tabs={[
              { id: "units", label: "Units", count: unitsState.ready ? S.ephys.units.list.length : undefined, content: <UnitsTable view={units} ephys={S.ephys} /> },
              { id: "analysis", label: "Trial analysis", count: on.analysis ? undefined : "off", content: on.analysis
                ? <TrialAnalysisPanel psth={psth} view={units} design={design} onShowRaw={showRaw} regionColor={(r) => brain.regionColor(r)} initialTab={linkTab} initialContrast={linkTest}
                    onColorBy={() => { setElement(elements, "brain", true); setTimeout(() => fly(4), 700); }} />
                : <EmptyState title="Trial analysis is off" action={<button className="fg-btn primary" onClick={() => setElement(elements, "analysis", true)}>Run trial analysis</button>}
                    note="≈ 4 MB from the shared cache, or computed once here and shared.">
                    Each unit's firing around stimulus onset, first movement and feedback, split by stimulus side and contrast, block, choice and outcome: population PSTHs per region, a heatmap of all units, selectivity tests, and trial-by-trial rasters.
                  </EmptyState> },
            ]} />
        : <Inspector tabs={[{ id: "units", label: "Units", content: (
            <EmptyState title="No neural data loaded" action={<button className="fg-btn primary" onClick={() => setElement(elements, "spikes", true)}>Load spikes</button>}
              note="From the shared cache. If this session isn't cached yet, someone with an upload key computes it once.">
              Spikes list this session's well-isolated units with their regions and metrics, their responses around stimulus, movement and feedback, and their places in the brain.
            </EmptyState>) }]} />}>
      <SplitPane direction="column" sizes={[0.64, 0.36]} storageKey="ibl-center">
        <StageWithOverlays
          stage={<Scene3D audio={bus} views={views} onStage={(s) => { setStage(s); (window as any).fg.stage = s; }}>
            <HeadFixedRig driver={driver} onLayer={setRig} />
            {on.brain && <StageLayer layer={brain} />}
            {on.brain && on.spikes && <Spikes3D ephys={S.ephys} view={units} brain={brain} unitActions={(u) => unitActions(u.index)} />}
            {on.video && <StageLayer layer={video} />}
            {probeViewEver && <ProbeView ephys={S.ephys} view={units} regionColor={(acr) => brain.regionColor(acr)} visible={on.probeview} onLayer={setPv} />}
          </Scene3D>}
          bottomCenter={<ViewButtons bar stage={stage} views={views} />} />
        <div className="fg-view-dock">
          <Transport now={<Now S={S} />} onStep={(d) => gotoTrial(S, clock, d)} stepKeys>
            <SoundButton bus={bus} channels={["task", "stimulus", "wheel", "licks", "spikes", "raw"]} />
          </Transport>
          <div className="fg-timeline-box"><Timeline lanes={lanes} span={20} /></div>
        </div>
      </SplitPane>
    </AppFrame>
  );
}

/** a unit's place in the enlarged brain (from its channel coordinates) */
function brainUnitWorld(S: IblSession, brain: BrainLayer, u: number) {
  const U = S.ephys.units; if (!U.ready) return null;
  const unit = U.list[u]; return unit?.ras ? brain.rasToWorld(unit.ras) : null;
}

/** the optional layers, grouped the way a person thinks about a session; nothing loads until switched on */
function layerItems(S: IblSession, r: Record<string, any[]>, units: UnitView, pv: ProbeViewLayer | null): ElementItem[] {
  return [
    { id: "wheel", group: "Behaviour", label: "Wheel", short: "turns, 1 kHz", size: "≈ 9 MB / 20 min", resources: r.wheel,
      description: "The wheel the mouse turns to respond (1 kHz): turns the wheel in the scene, moves the stimulus in closed loop, plays its rolling sound, plus a timeline lane. Loaded around the playhead." },
    { id: "licks", group: "Behaviour", label: "Licks", short: "from the video", size: "≈ 0.3 MB", resources: r.licks,
      description: "Lick times detected from the tongue in the video: the tongue flicks and ticks on each lick, plus a timeline lane." },
    { id: "pupil", group: "Behaviour", label: "Pupil diameter", short: "eye tracking", size: "≈ 5 MB", resources: r.pupil,
      description: "Pupil size from eye tracking: scales the pupil on the model's eye, plus a timeline lane." },
    { id: "motion", group: "Behaviour", label: "Face motion", short: "motion energy", size: "≈ 5 MB", resources: r.motion,
      description: "Motion energy of the face/whisker region in the video, as a timeline lane." },
    { id: "video", group: "Behaviour", label: "Left camera video", short: "face and paws", size: "streamed", key: "4", resources: r.video,
      unavailable: S.assets.videoLeft ? undefined : "no left-camera video for this session",
      description: "The left camera's video (face and paws), shown on a screen linked to the camera and kept in sync with the session. Key 4." },
    { id: "brain", group: "Neural", label: "Brain & probes", short: "Allen atlas", size: "≈ 1.5 MB", key: "5", resources: r.brain,
      description: "The two probes placed in the Allen brain atlas (shown enlarged above the rig, linked to the head), with the brain regions they pass through. Key 5." },
    { id: "spikes", group: "Neural", label: "Spikes", short: "good units", size: "cached or computed", resources: r.spikes, settings: units.settings,
      description: "Spike times of every well-isolated unit: a raster lane on the timeline, the units in the brain (with Brain & probes) flashing and clicking as they spike, and the Units panel. They come from the shared cache (chunks load around the playhead). If this session isn't cached yet, someone with an upload key computes it once (their browser reads ~250 MB) and shares it." },
    { id: "probeview", group: "Neural", label: "Probe view", short: "spikes and raw voltage", size: "≈ 0.5 MB", key: "6", resources: r.probeview, settings: pv?.settings,
      description: "The chosen probes stood upright beside the rig, side by side, with time flowing toward them: spikes fly in and land at their units' positions (if this session's spikes are precomputed), and/or the raw voltage of every channel streams in (~3 MB/s per probe, best at 0.1×). Key 6.",
      quick: () => pv ? [{ key: "showSpikes", label: "Spikes", hint: "Spikes fly in and land at their units' positions (needs this session's spikes precomputed in the shared cache)" }, { key: "showRaw", label: "Raw voltage", hint: "Streams the raw AP band of every channel of each shown probe (~3 MB/s per probe, best at 0.1×)" }, ...pv.probeToggles()] : [] },
    { id: "analysis", group: "Analysis", label: "Trial analysis", short: "PSTHs by condition", size: "≈ 4 MB cached", needs: "spikes", resources: r.analysis,
      description: "Every unit's firing around stimulus onset, the first wheel movement and feedback, split by the task's conditions (stimulus side and contrast, block, choice, outcome): population PSTHs per brain region, a heatmap of all units, selectivity tests that can colour the units in the brain, and trial-by-trial rasters (one unit in every trial, every unit in one trial; click to go there, then see the raw voltage). Needs the spikes; the PSTHs come from the shared cache, or are computed once in a browser (reading the task's spike times) and shared." },
  ];
}
