// The top bar: where you are (the study, then this subject, with the session picker), a line of facts,
// and the places to go (study view, About, the dataset elsewhere, keyboard keys, theme).
import { useEffect, useMemo, useState } from "react";
import { TopBar, Menu, MenuItem, KeyHints, ThemeToggle } from "@figlets/lib1/layout";
import { AboutButton, nwbAboutSections, encoreDataset, encoreAboutSections, encoreLink, type About } from "@figlets/lib1/about";
import { assetLinks } from "@figlets/lib1/nwb";
import { IblSession, DANDISET, listSessions } from "./data";
import { aboutIbl } from "./about";

export const KEYS: [string, string][] = [
  ["Space", "play / pause"], ["[  ]", "slower / faster"], ["←  →", "previous / next trial"],
  ["1 – 6", "camera views"], ["M", "sound on / off"], ["A", "about this experiment"],
];

export function Header({ S, sessionId }: { S: IblSession; sessionId: string }) {
  const M = S.meta;
  const [links, setLinks] = useState<{ dandiset: string; neurosift: string } | null>(null);
  const [sessions, setSessions] = useState<{ id: string; label: string; detail?: string }[]>([]);
  const [encore, setEncore] = useState<{ label: string; href: string } | null>(null);
  useEffect(() => {
    assetLinks(DANDISET, S.mainAsset.asset_id).then(setLinks, () => {});
    listSessions().then(setSessions, () => {});
    encoreDataset("dandi", DANDISET).then((r) => setEncore(encoreLink(r)), () => {});
  }, [S]);
  useEffect(() => { document.title = `sub-${M.subject} · IBL session`; }, [M]);
  const about = useMemo(() => buildAbout(S), [S]);
  const list = sessions.length ? sessions : [{ id: sessionId, label: `sub-${M.subject}`, detail: sessionId.slice(0, 8) }];
  return (
    <TopBar
      crumbs={[
        { label: "IBL Brain-Wide Map", href: "./study.html", title: "Every summarised session of the Brain-Wide Map at once: which regions are selective for the stimulus, choice, feedback and block prior, with links back to the sessions" },
        { label: `sub-${M.subject}`, sub: sessionId.slice(0, 8), title: "Choose another session", picker: (
          <select value={sessionId} onChange={(e) => { location.search = `?session=${e.target.value}`; }} aria-label="Session">
            {list.map((s) => <option key={s.id} value={s.id}>{s.label} {s.detail ?? ""}</option>)}
          </select>) },
      ]}
      facts={[M.lab, M.start.slice(0, 10), `${Math.round(M.duration / 60)} min`]}
      factsTitle={`Lab · recording date · length · protocol ${M.protocol ?? ""}`}
      actions={<>
        <a className="fg-btn ghost" href="./study.html">Study view</a>
        <AboutButton about={about} label="About" />
        <Menu label="Sources" title="This dataset elsewhere">
          <div className="fg-menu-hd">DANDI:{DANDISET}</div>
          {links ? <>
            <MenuItem href={links.dandiset} detail="the dataset's page">DANDI archive</MenuItem>
            <MenuItem href={links.neurosift} detail="browse the NWB file">Neurosift</MenuItem>
          </> : <div className="fg-menu-note">looking up links…</div>}
          {encore && <MenuItem href={encore.href} detail="the paper's claims, tested on this data" title="Encore Science">{encore.label}</MenuItem>}
          {M.protocol && <div className="fg-menu-note fg-mono">{M.protocol}</div>}
        </Menu>
        <Menu label={<kbd>?</kbd>} title="Keyboard shortcuts"><KeyHints keys={KEYS} note="Click a part of the rig (camera, mouse, wheel, eye, mouth) for its data." /></Menu>
        <ThemeToggle />
      </>} />
  );
}

/** the task and this view (ours), then a link to Encore Science, then the dataset and session metadata */
async function buildAbout(S: IblSession): Promise<About> {
  await S.trials.load();
  const M = S.meta;
  const [encore, meta] = await Promise.all([encoreDataset("dandi", S.dandiset).catch(() => null), nwbAboutSections(S)]);
  return { title: "About this experiment", subtitle: `IBL Brain-Wide Map · sub-${M.subject} · ${M.start.slice(0, 10)}`, sections: [...aboutIbl(S), ...encoreAboutSections(encore), ...meta] };
}
