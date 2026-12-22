// The dashboard shell: the page (masthead, crumbs, footer: DashboardPage from @figlets/lib1/layout),
// routing and the panel grid. The panels themselves are listed in src/layout.tsx; this file rarely
// needs to change.
import { useEffect } from "react";
import { DashboardPage, ThemeToggle } from "@figlets/lib1/layout";
import { DASHBOARD } from "./dashboard.config";
import { DandisetContext, DashboardGrid, dandisetUrl, neurosiftDandisetUrl, overviewHref, useDandiset, useRoute } from "@figlets/lib1/dandi";
import { assetPage, overview } from "./layout";

export default function App() {
  return (
    <DandisetContext.Provider value={{ dandisetId: DASHBOARD.dandisetId, version: DASHBOARD.version }}>
      <Shell />
    </DandisetContext.Provider>
  );
}

function Shell() {
  const route = useRoute();
  const meta = useDandiset();
  const title = DASHBOARD.title || meta.data?.name || `Dandiset ${DASHBOARD.dandisetId}`;
  useEffect(() => {
    document.title = title;
  }, [title]);
  useEffect(() => {
    window.scrollTo(0, 0); // (braces: scrollTo returns a Promise in newer browsers, which React would call as a cleanup)
  }, [route]);

  return (
    <DashboardPage
      kicker={`DANDI:${DASHBOARD.dandisetId}`}
      title={title}
      facts={[DASHBOARD.version === "draft" ? "draft" : `version ${DASHBOARD.version}`]}
      links={[
        { label: "DANDI Archive", href: dandisetUrl(DASHBOARD.dandisetId, DASHBOARD.version) },
        { label: "Neurosift", href: neurosiftDandisetUrl(DASHBOARD.dandisetId) },
      ]}
      actions={<ThemeToggle />}
      crumbs={route.page === "asset" ? <>
        <a href={overviewHref}>← Overview</a>
        <span className="fg-faint">/</span>
        <span className="fg-mono">{route.path ?? route.assetId}</span>
      </> : undefined}
      footer={<>Data from the <a href="https://dandiarchive.org" target="_blank" rel="noreferrer">DANDI Archive</a>, read in your browser. Built with <a href="https://github.com/figlets/lib1" target="_blank" rel="noreferrer">figlets</a>.</>}>
      {route.page === "overview" ? (
        <DashboardGrid panels={overview} />
      ) : (
        <DashboardGrid key={route.assetId} panels={assetPage({ assetId: route.assetId, path: route.path })} />
      )}
    </DashboardPage>
  );
}
