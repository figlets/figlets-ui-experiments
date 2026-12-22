// @figlets/lib1/layout: the theme (design tokens, light by default, dark as an option) and layout
// primitives: the app frame (top bar, rail, inspector), panels, split panes, tabs, a stage with
// overlays and a dock, cards, menus, info and settings buttons, a loading list, and "Show more"
// opt-in elements. Importing this module installs the theme; put class="fg-root" on <body>.
import { installTheme } from "../core/index";
import "./theme.css";
installTheme();
export { Panel, SplitPane, Tabs, StageWithOverlays, Card, InfoButton, SettingsButton, LoadingList, useDomTips, useResources } from "./components";
export { ShowMore, Switch, createElements, useElement, setElement, type Elements, type ElementItem, type QuickToggle } from "./show-more";
export { AppFrame, TopBar, Rail, Menu, MenuItem, KeyHints, ThemeToggle, EmptyState, DataStatus, Inspector, OpeningPage, DashboardPage, type Crumb, type InspectorTab } from "./frame";
export { Icon, ICON_SVG, gearPath, type IconName } from "./icons";
export { tooltip, bindDomTips, renderTip, type TipContent, type TipAction } from "./tooltip";
export { settingsPanel } from "./settings-panel";
export { BatchView, useBatch, useKeepAwake, batchCsv, saveText, JOB_COLORS } from "./batch-view";
